import { NextResponse } from "next/server";
import { agentManager } from "@/lib/bridge/agent-manager";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: Request,
  context: RouteContext,
) {
  const { id } = await context.params;
  const result = await agentManager.sendCommand(id, "screenshot");

  if (!result.success && result.error === "Agent not found") {
    return NextResponse.json({ error: result.error }, { status: 404 });
  }

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    output: result.output,
    screenshotBase64: result.screenshotBase64,
    isScreenshot: true,
  });
}
