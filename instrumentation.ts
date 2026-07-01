export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startBridge } = await import("./lib/bridge/agent-manager");
    startBridge();
  }
}
