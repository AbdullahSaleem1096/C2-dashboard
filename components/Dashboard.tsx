"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AgentList } from "@/components/AgentList";
import { CommandPanel } from "@/components/CommandPanel";
import { OutputTerminal } from "@/components/OutputTerminal";
import type {
  AgentInfo,
  CommandHistoryEntry,
  CommandResult,
} from "@/lib/types";

function upsertAgent(list: AgentInfo[], agent: AgentInfo): AgentInfo[] {
  const index = list.findIndex((item) => item.id === agent.id);
  if (index === -1) {
    return [...list, agent];
  }

  const next = [...list];
  next[index] = agent;
  return next;
}

export function Dashboard() {
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [listenPort, setListenPort] = useState(4444);
  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<CommandHistoryEntry[]>([]);

  const selectedAgent = useMemo(
    () => agents.find((agent) => agent.id === selectedId) ?? null,
    [agents, selectedId],
  );

  const refreshAgents = useCallback(async () => {
    const response = await fetch("/api/agents", { cache: "no-store" });
    if (!response.ok) {
      return;
    }

    const data = await response.json();
    setAgents(data.agents ?? []);
    setListenPort(data.listenPort ?? 4444);
    setRunning(Boolean(data.running));
  }, []);

  useEffect(() => {
    void refreshAgents();
  }, [refreshAgents]);

  useEffect(() => {
    const source = new EventSource("/api/events");

    source.addEventListener("init", (event) => {
      const data = JSON.parse((event as MessageEvent).data) as {
        agents: AgentInfo[];
        listenPort: number;
        running: boolean;
      };
      setAgents(data.agents ?? []);
      setListenPort(data.listenPort ?? 4444);
      setRunning(Boolean(data.running));
    });

    source.addEventListener("agent-added", (event) => {
      const agent = JSON.parse((event as MessageEvent).data) as AgentInfo;
      setAgents((current) => upsertAgent(current, agent));
    });

    source.addEventListener("agent-ready", (event) => {
      const agent = JSON.parse((event as MessageEvent).data) as AgentInfo;
      setAgents((current) => upsertAgent(current, agent));
    });

    source.addEventListener("agent-updated", (event) => {
      const agent = JSON.parse((event as MessageEvent).data) as AgentInfo;
      setAgents((current) => upsertAgent(current, agent));
    });

    source.addEventListener("agent-removed", (event) => {
      const data = JSON.parse((event as MessageEvent).data) as { id: string };
      setAgents((current) => current.filter((agent) => agent.id !== data.id));
      setSelectedId((current) => (current === data.id ? null : current));
    });

    source.onerror = () => {
      void refreshAgents();
    };

    return () => {
      source.close();
    };
  }, [refreshAgents]);

  useEffect(() => {
    if (selectedId && !agents.some((agent) => agent.id === selectedId)) {
      setSelectedId(null);
    }
  }, [agents, selectedId]);

  async function appendHistory(
    command: string,
    result: CommandResult,
  ): Promise<void> {
    setHistory((current) => [
      {
        id: crypto.randomUUID(),
        command,
        output: result.error ?? result.output,
        timestamp: new Date().toISOString(),
        success: result.success,
        isScreenshot: result.isScreenshot,
        screenshotBase64: result.screenshotBase64,
      },
      ...current,
    ]);
  }

  async function runCommand(command: string): Promise<void> {
    if (!selectedId) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/agents/${selectedId}/command`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command }),
      });

      const result = (await response.json()) as CommandResult & {
        error?: string;
      };

      if (!response.ok) {
        await appendHistory(command, {
          success: false,
          output: "",
          isScreenshot: false,
          error: result.error ?? "Request failed",
        });
        return;
      }

      await appendHistory(command, result);
    } finally {
      setLoading(false);
    }
  }

  async function captureScreenshot(): Promise<void> {
    if (!selectedId) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/agents/${selectedId}/screenshot`);
      const result = (await response.json()) as CommandResult & {
        error?: string;
      };

      if (!response.ok) {
        await appendHistory("screenshot", {
          success: false,
          output: "",
          isScreenshot: false,
          error: result.error ?? "Screenshot failed",
        });
        return;
      }

      await appendHistory("screenshot", {
        success: true,
        output: result.output ?? "Screenshot captured.",
        isScreenshot: true,
        screenshotBase64: result.screenshotBase64,
      });
    } finally {
      setLoading(false);
    }
  }

  async function disconnectSelected(): Promise<void> {
    if (!selectedId) {
      return;
    }

    await fetch(`/api/agents/${selectedId}/disconnect`, { method: "POST" });
    setSelectedId(null);
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800 bg-zinc-950/90 px-6 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-sky-400">
              Consent-Based Monitoring
            </p>
            <h1 className="text-2xl font-semibold text-white">
              Device Management Dashboard
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Manage office laptops with employee consent over your local network.
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 px-4 py-3 text-sm text-zinc-300">
            <span className="text-zinc-500">Connected:</span>{" "}
            <span className="font-semibold text-white">{agents.length}</span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 p-4 lg:grid lg:grid-cols-[320px_1fr] lg:gap-0 lg:p-0">
        <AgentList
          agents={agents}
          selectedId={selectedId}
          listenPort={listenPort}
          running={running}
          onSelect={setSelectedId}
        />

        <div className="flex min-h-0 flex-col gap-4 p-4 lg:min-h-screen">
          <CommandPanel
            agent={selectedAgent}
            loading={loading}
            onRunCommand={runCommand}
            onScreenshot={captureScreenshot}
            onDisconnect={disconnectSelected}
          />
          <OutputTerminal entries={history} loading={loading} />
        </div>
      </main>
    </div>
  );
}
