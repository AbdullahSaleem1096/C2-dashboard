import { EventEmitter } from "events";
import type { Socket } from "net";
import { bufferToText, isBmpData, receiveMessage, sendMessage } from "./protocol";
import type { AgentInfo, AgentStatus, CommandResult } from "./types";

export class AgentConnection extends EventEmitter {
  readonly id: string;
  readonly ipAddress: string;
  readonly port: number;
  readonly connectedAt: Date;

  private socket: Socket;
  private hostname = "Unknown";
  private username = "Unknown";
  private status: AgentStatus = "connecting";
  private commandChain: Promise<void> = Promise.resolve();
  private destroyed = false;

  constructor(id: string, socket: Socket) {
    super();
    this.id = id;
    this.socket = socket;
    this.connectedAt = new Date();
    this.ipAddress = socket.remoteAddress?.replace("::ffff:", "") ?? "unknown";
    this.port = socket.remotePort ?? 0;

    socket.on("close", () => this.handleDisconnect());
    socket.on("error", () => this.handleDisconnect());
  }

  getInfo(): AgentInfo {
    return {
      id: this.id,
      hostname: this.hostname,
      username: this.username,
      ipAddress: this.ipAddress,
      port: this.port,
      status: this.status,
      connectedAt: this.connectedAt.toISOString(),
      lastSeenAt: new Date().toISOString(),
    };
  }

  async initialize(): Promise<void> {
    try {
      this.hostname =
        bufferToText(await this.runCommandInternal("hostname")).trim() ||
        "Unknown";
      this.username =
        bufferToText(await this.runCommandInternal("whoami")).trim() ||
        "Unknown";
      this.status = "online";
      this.emit("updated", this.getInfo());
    } catch {
      this.handleDisconnect();
    }
  }

  async sendCommand(command: string): Promise<CommandResult> {
    if (this.destroyed || this.status === "offline") {
      return {
        success: false,
        output: "",
        isScreenshot: false,
        error: "Agent is disconnected",
      };
    }

    return new Promise((resolve) => {
      this.commandChain = this.commandChain.then(async () => {
        if (this.destroyed) {
          resolve({
            success: false,
            output: "",
            isScreenshot: false,
            error: "Agent disconnected during command queue",
          });
          return;
        }

        try {
          const raw = await this.runCommandInternal(command);
          const screenshot = command === "screenshot" && isBmpData(raw);

          resolve({
            success: true,
            output: screenshot
              ? "Screenshot captured successfully."
              : bufferToText(raw),
            isScreenshot: screenshot,
            screenshotBase64: screenshot ? raw.toString("base64") : undefined,
          });
        } catch (error) {
          resolve({
            success: false,
            output: "",
            isScreenshot: false,
            error: error instanceof Error ? error.message : "Command failed",
          });
        }
      });
    });
  }

  disconnect(): void {
    if (this.destroyed) {
      return;
    }

    this.destroyed = true;
    this.status = "offline";

    void this.runCommandInternal("exit").catch(() => undefined);

    if (!this.socket.destroyed) {
      this.socket.destroy();
    }

    this.emit("disconnected", this.id);
  }

  private async runCommandInternal(command: string): Promise<Buffer> {
    if (this.socket.destroyed) {
      throw new Error("Socket is closed");
    }

    const previousStatus = this.status;
    this.status = "busy";
    this.emit("updated", this.getInfo());

    try {
      await sendMessage(this.socket, command);
      const response = await receiveMessage(this.socket);
      this.status = this.destroyed ? "offline" : "online";
      this.emit("updated", this.getInfo());
      return response;
    } catch (error) {
      this.handleDisconnect();
      throw error;
    } finally {
      if (!this.destroyed && this.status === "busy") {
        this.status = previousStatus === "offline" ? "offline" : "online";
        this.emit("updated", this.getInfo());
      }
    }
  }

  private handleDisconnect(): void {
    if (this.destroyed) {
      return;
    }

    this.destroyed = true;
    this.status = "offline";

    if (!this.socket.destroyed) {
      this.socket.destroy();
    }

    this.emit("disconnected", this.id);
    this.emit("updated", this.getInfo());
  }
}
