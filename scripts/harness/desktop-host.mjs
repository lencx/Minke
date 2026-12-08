/**
 * Minke's process adapter for DSH's public runProfile interface.
 * The Web profile supplies the browser entry for the Electron window and Remote Access.
 */
import { installDesktopQuitInspection } from "../../vendor/deepseek-harness/apps/desktop-host/src/quit-inspection.ts";

/** Own the private parent channel through boot, inspection, and profile disposal. */
export async function runDesktopHost(boot, channel = process) {
  if (!channel.connected) return;
  const send = message => new Promise((resolve, reject) => {
    if (!channel.connected || channel.send === undefined) { resolve(); return; }
    channel.send(message, error => error == null ? resolve() : reject(error));
  });
  let running;
  let inspectQuit;
  let stopping;
  const application = Promise.resolve().then(boot);
  const stop = () => stopping ??= (async () => {
    const applicationResult = await application.catch(() => undefined);
    if (applicationResult !== undefined) {
      await applicationResult.shutdown.shutdown(0);
      await send({ type: "shutdown-complete" });
    }
    if (channel.connected) channel.disconnect();
  })();
  const onMessage = message => {
    if (typeof message !== "object" || message === null) return;
    if (message.type === "shutdown") {
      void stop().catch(error => { console.error(error); channel.exitCode = 1; });
      return;
    }
    if (message.type !== "quit-inspection" || !Number.isSafeInteger(message.requestId)) return;
    void (async () => {
      try {
        if (inspectQuit === undefined || stopping !== undefined) throw new Error("Desktop Host is unavailable");
        const inspection = await inspectQuit();
        if (stopping !== undefined) throw new Error("Desktop Host is stopping");
        await send({ type: "quit-inspection", requestId: message.requestId, ...inspection });
      } catch (error) {
        await send({ type: "quit-inspection", requestId: message.requestId,
          activeTasks: true, scheduledTasks: false,
          error: error instanceof Error ? error.message : String(error) });
      }
    })().catch(error => console.error(error));
  };
  const onDisconnect = () => { void stop().catch(error => { console.error(error); channel.exitCode = 1; }); };
  channel.on("message", onMessage);
  channel.once("disconnect", onDisconnect);
  try {
    running = await application;
    if (stopping !== undefined || !channel.connected) { await stop(); return; }
    const { ctx } = running;
    inspectQuit = installDesktopQuitInspection(ctx);
    const origin = `http://127.0.0.1:${String(ctx.webServer.port)}`;
    const entries = [];
    ctx.emit(ctx.webServer, "webserver/entry-url", origin, entries);
    const entry = entries.find(candidate => candidate.open && new URL(candidate.url).origin === origin);
    if (entry === undefined) throw new Error("DSH Web did not publish a loopback browser entry");
    await send({ type: "ready", url: entry.url });
  } catch (error) {
    channel.off("message", onMessage);
    channel.off("disconnect", onDisconnect);
    if (running !== undefined) await stop().catch(failure => console.error(failure));
    throw error;
  }
}
