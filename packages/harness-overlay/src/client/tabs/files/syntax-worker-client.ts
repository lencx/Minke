import {
  FILES_SYNTAX_ASSETS_PATH,
  FILES_SYNTAX_HIGHLIGHT_MAX_CHARACTERS,
  type FileManagerCodeTheme,
} from "@minke/harness-overlay/tabs/files-contract.ts";
import type { HighlightedFileCode } from "./syntax-highlight.ts";
import type { SyntaxWorkerReply, SyntaxWorkerRequest } from "./syntax-worker.ts";

declare const __MINKE_SYNTAX_ENGINE_FILE__: string;
declare const __MINKE_SYNTAX_WORKER_FILE__: string;

interface PendingHighlight {
  readonly resolve: (result: HighlightedFileCode | undefined) => void;
  readonly reject: (reason: unknown) => void;
}

const workerIdleMs = 30_000;
const pending = new Map<number, PendingHighlight>();
let worker: Worker | undefined;
let workerUnavailable = false;
let nextRequest = 0;
let idleTimer: ReturnType<typeof setTimeout> | undefined;

function syntaxAsset(file: string): string {
  return new URL(`${FILES_SYNTAX_ASSETS_PATH.slice(1)}/${file}`, document.baseURI).href;
}

function closeWorker(): void {
  clearTimeout(idleTimer);
  worker?.terminate();
  worker = undefined;
}

function failWorker(reason: unknown): void {
  workerUnavailable = true;
  closeWorker();
  for (const job of pending.values()) job.reject(reason);
  pending.clear();
}

function startWorker(): Worker {
  const started = new Worker(syntaxAsset(__MINKE_SYNTAX_WORKER_FILE__), {
    type: "module",
    name: "minke-files-syntax",
  });
  started.onmessage = ({ data }: MessageEvent<SyntaxWorkerReply>) => {
    const job = pending.get(data.id);
    if (job === undefined) return;
    pending.delete(data.id);
    if (pending.size === 0) idleTimer = setTimeout(closeWorker, workerIdleMs);
    job.resolve(data.result);
  };
  started.onerror = failWorker;
  started.onmessageerror = failWorker;
  return started;
}

async function highlightInWorker(request: SyntaxWorkerRequest): Promise<HighlightedFileCode | undefined> {
  const current = worker ??= startWorker();
  clearTimeout(idleTimer);
  return new Promise((resolve, reject) => {
    pending.set(request.id, { resolve, reject });
    try {
      current.postMessage(request);
    } catch (error) {
      failWorker(error);
    }
  });
}

export async function highlightFileCode(
  path: string,
  content: string,
  theme: FileManagerCodeTheme = "github-light-default",
): Promise<HighlightedFileCode | undefined> {
  if (!workerUnavailable && typeof Worker === "function") {
    try {
      const prefix = content.slice(0, FILES_SYNTAX_HIGHLIGHT_MAX_CHARACTERS);
      const result = await highlightInWorker({ id: ++nextRequest, path, content: prefix, theme });
      if (result === undefined || prefix.length === content.length) return result;
      return {
        ...result,
        partiallyHighlighted: true,
        remainder: result.remainder + content.slice(prefix.length),
      };
    } catch {
      workerUnavailable = true;
    }
  }
  const engine = await import(syntaxAsset(__MINKE_SYNTAX_ENGINE_FILE__)) as typeof import("./syntax-highlight.ts");
  return engine.highlightFileCode(path, content, theme);
}
