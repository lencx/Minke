import type { FileManagerCodeTheme } from "@minke/harness-overlay/tabs/files-contract.ts";
import { highlightFileCode, type HighlightedFileCode } from "./syntax-highlight.ts";

export interface SyntaxWorkerRequest {
  readonly id: number;
  readonly path: string;
  readonly content: string;
  readonly theme: FileManagerCodeTheme;
}

export interface SyntaxWorkerReply {
  readonly id: number;
  readonly result: HighlightedFileCode | undefined;
}

const scope = globalThis as unknown as {
  onmessage: (event: MessageEvent<SyntaxWorkerRequest>) => void;
  postMessage(reply: SyntaxWorkerReply): void;
};

scope.onmessage = async ({ data }) => {
  const result = await highlightFileCode(data.path, data.content, data.theme).catch(() => undefined);
  scope.postMessage({ id: data.id, result });
};
