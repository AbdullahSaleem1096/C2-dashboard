import { NextRequest, NextResponse } from "next/server";
import { agentManager } from "@/lib/bridge/agent-manager";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(
  request: NextRequest,
  context: RouteContext,
) {
  const { id } = await context.params;

  let body: { command?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 },
    );
  }

  const command = body.command?.trim();
  if (!command) {
    return NextResponse.json(
      { error: "Command is required" },
      { status: 400 },
    );
  }

  const result = await agentManager.sendCommand(id, command);
  if (!result.success && result.error === "Agent not found") {
    return NextResponse.json({ error: result.error }, { status: 404 });
  }

  return NextResponse.json(result);
}
