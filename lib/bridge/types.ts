export type AgentStatus = "connecting" | "online" | "busy" | "offline";

export interface AgentInfo {
  id: string;
  hostname: string;
  username: string;
  ipAddress: string;
  port: number;
  status: AgentStatus;
  connectedAt: string;
  lastSeenAt: string;
}

export interface CommandResult {
  success: boolean;
  output: string;
  isScreenshot: boolean;
  screenshotBase64?: string;
  error?: string;
}
