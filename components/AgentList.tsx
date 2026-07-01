"use client";

import type { AgentInfo } from "@/lib/types";

function statusColor(status: AgentInfo["status"]): string {
  switch (status) {
    case "online":
      return "bg-emerald-500";
    case "busy":
      return "bg-amber-400";
    case "connecting":
      return "bg-sky-400 animate-pulse";
    default:
      return "bg-zinc-500";
  }
}

function statusLabel(status: AgentInfo["status"]): string {
  switch (status) {
    case "online":
      return "Online";
    case "busy":
      return "Busy";
    case "connecting":
      return "Connecting";
    default:
      return "Offline";
  }
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface AgentListProps {
  agents: AgentInfo[];
  selectedId: string | null;
  listenPort: number;
  running: boolean;
  onSelect: (id: string) => void;
}

export function AgentList({
  agents,
  selectedId,
  listenPort,
  running,
  onSelect,
}: AgentListProps) {
  return (
    <aside className="flex h-full w-full flex-col border-r border-zinc-800 bg-zinc-950">
      <div className="border-b border-zinc-800 px-4 py-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
          Connected Devices
        </p>
        <h2 className="mt-1 text-lg font-semibold text-white">
          Office Laptops
        </h2>
        <p className="mt-2 text-sm text-zinc-400">
          {running ? (
            <>
              Listening on port{" "}
              <span className="font-mono text-zinc-200">{listenPort}</span>
            </>
          ) : (
            "Bridge starting..."
          )}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {agents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 px-4 py-8 text-center">
            <p className="text-sm font-medium text-zinc-300">No agents connected</p>
            <p className="mt-2 text-xs leading-5 text-zinc-500">
              Deploy the agent on employee laptops with consent. Agents will
              appear here when they connect to this controller.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {agents.map((agent) => {
              const selected = agent.id === selectedId;
              return (
                <li key={agent.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(agent.id)}
                    className={`w-full rounded-xl border px-3 py-3 text-left transition ${
                      selected
                        ? "border-sky-500/60 bg-sky-500/10"
                        : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700 hover:bg-zinc-900"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {agent.hostname}
                        </p>
                        <p className="truncate text-xs text-zinc-400">
                          {agent.username}
                        </p>
                      </div>
                      <span
                        className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${statusColor(agent.status)}`}
                        title={statusLabel(agent.status)}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
                      <span className="font-mono">{agent.ipAddress}</span>
                      <span>{formatTime(agent.connectedAt)}</span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
