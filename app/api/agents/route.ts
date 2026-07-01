import { NextResponse } from "next/server";
import { agentManager } from "@/lib/bridge/agent-manager";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    listenPort: agentManager.getListenPort(),
    running: agentManager.isRunning(),
    agents: agentManager.listAgents(),
  });
}
