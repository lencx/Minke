export const inject = ["desktopFiles", "webServer"];

/** Replace only the OS launch, retaining the real Remote and Host path verification. */
export function apply(ctx) {
  const openedPaths = [];
  ctx.effect(() => {
    const desktopFiles = ctx.desktopFiles;
    const { openPath, canOpenPath } = desktopFiles;
    desktopFiles.openPath = async (path, signal) => { signal.throwIfAborted(); openedPaths.push(path); };
    desktopFiles.canOpenPath = () => true;
    return () => { desktopFiles.openPath = openPath; desktopFiles.canOpenPath = canOpenPath; };
  }, "smoke: native file opener");
  ctx.webServer.register({
    kind: "exact", path: "/smoke/opened-paths",
    handler(_request, response) {
      response.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      response.end(JSON.stringify(openedPaths));
    },
  });
}
