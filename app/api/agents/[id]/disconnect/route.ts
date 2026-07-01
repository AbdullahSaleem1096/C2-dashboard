import { NextResponse } from "next/server";
import { agentManager } from "@/lib/bridge/agent-manager";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(
  _request: Request,
  context: RouteContext,
) {
  const { id } = await context.params;
  const disconnected = agentManager.disconnectAgent(id);

  if (!disconnected) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
