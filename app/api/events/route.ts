import { agentManager } from "@/lib/bridge/agent-manager";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const encoder = new TextEncoder();
  let cleanup: (() => void) | undefined;

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        );
      };

      send("init", {
        listenPort: agentManager.getListenPort(),
        running: agentManager.isRunning(),
        agents: agentManager.listAgents(),
      });

      const onAdded = (agent: unknown) => send("agent-added", agent);
      const onReady = (agent: unknown) => send("agent-ready", agent);
      const onUpdated = (agent: unknown) => send("agent-updated", agent);
      const onRemoved = (id: string) => send("agent-removed", { id });

      agentManager.on("agent-added", onAdded);
      agentManager.on("agent-ready", onReady);
      agentManager.on("agent-updated", onUpdated);
      agentManager.on("agent-removed", onRemoved);

      const heartbeat = setInterval(() => {
        controller.enqueue(encoder.encode(": heartbeat\n\n"));
      }, 15000);

      cleanup = () => {
        clearInterval(heartbeat);
        agentManager.off("agent-added", onAdded);
        agentManager.off("agent-ready", onReady);
        agentManager.off("agent-updated", onUpdated);
        agentManager.off("agent-removed", onRemoved);
      };
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
