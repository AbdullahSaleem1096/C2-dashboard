import { EventEmitter } from "events";
import { createServer, type Server } from "net";
import { randomUUID } from "crypto";
import { AgentConnection } from "./agent-connection";
import type { AgentInfo, CommandResult } from "./types";

class AgentManager extends EventEmitter {
  private server: Server | null = null;
  private agents = new Map<string, AgentConnection>();
  private listenPort = 4444;
  private started = false;

  start(port = 4444): void {
    if (this.started) {
      return;
    }

    this.listenPort = port;
    this.server = createServer((socket) => {
      const id = randomUUID();
      const agent = new AgentConnection(id, socket);

      this.agents.set(id, agent);

      agent.on("updated", (info: AgentInfo) => {
        this.emit("agent-updated", info);
      });

      agent.on("disconnected", (agentId: string) => {
        this.agents.delete(agentId);
        this.emit("agent-removed", agentId);
      });

      this.emit("agent-added", agent.getInfo());

      void agent.initialize().then(() => {
        this.emit("agent-ready", agent.getInfo());
      });
    });

    this.server.on("error", (error: NodeJS.ErrnoException) => {
      if (error.code === "EADDRINUSE") {
        console.error(
          `[bridge] Port ${this.listenPort} is already in use. Stop controller.exe or change CONTROLLER_PORT.`,
        );
      } else {
        console.error("[bridge] Server error:", error.message);
      }
    });

    this.server.listen(this.listenPort, "0.0.0.0", () => {
      this.started = true;
      console.log(
        `[bridge] Listening for agents on 0.0.0.0:${this.listenPort}`,
      );
    });
  }

  getListenPort(): number {
    return this.listenPort;
  }

  isRunning(): boolean {
    return this.started;
  }

  listAgents(): AgentInfo[] {
    return Array.from(this.agents.values()).map((agent) => agent.getInfo());
  }

  getAgent(id: string): AgentConnection | undefined {
    return this.agents.get(id);
  }

  async sendCommand(id: string, command: string): Promise<CommandResult> {
    const agent = this.agents.get(id);
    if (!agent) {
      return {
        success: false,
        output: "",
        isScreenshot: false,
        error: "Agent not found",
      };
    }

    return agent.sendCommand(command);
  }

  disconnectAgent(id: string): boolean {
    const agent = this.agents.get(id);
    if (!agent) {
      return false;
    }

    agent.disconnect();
    return true;
  }
}

const globalForBridge = globalThis as typeof globalThis & {
  __agentManager?: AgentManager;
};

export const agentManager =
  globalForBridge.__agentManager ?? new AgentManager();

if (process.env.NODE_ENV !== "production") {
  globalForBridge.__agentManager = agentManager;
}

export function startBridge(): void {
  const port = Number(process.env.CONTROLLER_PORT ?? "4444");
  agentManager.start(port);
}
