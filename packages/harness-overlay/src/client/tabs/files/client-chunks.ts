// The packaged client runs in DSH's module factory. Source consumers use normal imports.
declare const __MINKE_DSH_CLIENT_CHUNKS__: boolean;
declare const require: {
  async(file: "./client.file-icons.js"): Promise<typeof import("./file-icon-loader.ts")>;
  async(file: "./client.syntax-highlight.js"): Promise<typeof import("./syntax-worker-client.ts")>;
};

export function loadFileIconCatalog(): Promise<typeof import("./file-icon-loader.ts")> {
  return typeof __MINKE_DSH_CLIENT_CHUNKS__ !== "undefined" && __MINKE_DSH_CLIENT_CHUNKS__
    ? require.async("./client.file-icons.js")
    : import("./file-icon-loader.ts");
}

export function loadSyntaxHighlighter(): Promise<Pick<typeof import("./syntax-highlight.ts"), "highlightFileCode">> {
  return typeof __MINKE_DSH_CLIENT_CHUNKS__ !== "undefined" && __MINKE_DSH_CLIENT_CHUNKS__
    ? require.async("./client.syntax-highlight.js")
    : import("./syntax-highlight.ts");
}
