import { readFile, stat } from "node:fs/promises";
import { FILES_SYNTAX_ASSETS_PATH } from "../tabs/files-contract.ts";

export interface SyntaxAssetsWebServer {
  register(route: {
    readonly kind: "prefix";
    readonly path: string;
    readonly auth: "required";
    readonly resource: (request: Request) => Promise<Response>;
  }): () => void;
}

/** Serve the revisioned ESM graph emitted for Files by the product build. */
export function installMinkeSyntaxAssets(webServer: SyntaxAssetsWebServer): () => void {
  return webServer.register({
    kind: "prefix",
    path: FILES_SYNTAX_ASSETS_PATH,
    auth: "required",
    async resource(request) {
      const path = new URL(request.url).pathname;
      const name = path.slice(FILES_SYNTAX_ASSETS_PATH.length + 1);
      if (!/^(?:syntax-worker|syntax-engine|chunk)-[A-Z0-9]{8}\.js$/u.test(name)) {
        return new Response(null, { status: 404 });
      }
      const file = new URL(`./syntax/${name}`, import.meta.url);
      try {
        let body: Uint8Array<ArrayBuffer> | null = null;
        if (request.method === "HEAD") await stat(file);
        else body = await readFile(file);
        return new Response(body, {
          headers: {
            "content-type": "text/javascript; charset=utf-8",
            "cache-control": "private, max-age=31536000, immutable",
            "x-content-type-options": "nosniff",
          },
        });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
        return new Response(null, { status: 404 });
      }
    },
  });
}
