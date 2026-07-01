"use client";

import { FormEvent, useState } from "react";
import type { AgentInfo } from "@/lib/types";

const QUICK_COMMANDS = [
  { label: "System Info", command: "systeminfo" },
  { label: "IP Config", command: "ipconfig" },
  { label: "Running Processes", command: "tasklist" },
  { label: "Disk Space", command: "wmic logicaldisk get size,freespace,caption" },
];

interface CommandPanelProps {
  agent: AgentInfo | null;
  loading: boolean;
  onRunCommand: (command: string) => Promise<void>;
  onScreenshot: () => Promise<void>;
  onDisconnect: () => Promise<void>;
}

export function CommandPanel({
  agent,
  loading,
  onRunCommand,
  onScreenshot,
  onDisconnect,
}: CommandPanelProps) {
  const [command, setCommand] = useState("");

  const disabled = !agent || loading || agent.status === "offline";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = command.trim();
    if (!trimmed || disabled) {
      return;
    }

    await onRunCommand(trimmed);
    setCommand("");
  }

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-zinc-200">Remote Control</p>
          {agent ? (
            <p className="mt-1 text-sm text-zinc-400">
              Target:{" "}
              <span className="font-medium text-white">
                {agent.hostname}
              </span>{" "}
              ({agent.username})
            </p>
          ) : (
            <p className="mt-1 text-sm text-zinc-500">
              Select a connected device to send commands.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => void onScreenshot()}
            className="rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Screenshot
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => void onDisconnect()}
            className="rounded-lg border border-rose-900/60 px-3 py-2 text-sm text-rose-300 transition hover:border-rose-700 hover:bg-rose-950/40 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Disconnect
          </button>
        </div>
      </div>

      <form onSubmit={(event) => void handleSubmit(event)} className="mt-4">
        <label htmlFor="command" className="sr-only">
          Command
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="command"
            value={command}
            onChange={(event) => setCommand(event.target.value)}
            placeholder={
              agent
                ? "Enter command (e.g. whoami, dir C:\\Users)"
                : "Select a device first"
            }
            disabled={disabled}
            className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 font-mono text-sm text-white outline-none transition focus:border-sky-500 disabled:cursor-not-allowed disabled:opacity-40"
          />
          <button
            type="submit"
            disabled={disabled || !command.trim()}
            className="rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Run Command
          </button>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap gap-2">
        {QUICK_COMMANDS.map((item) => (
          <button
            key={item.command}
            type="button"
            disabled={disabled}
            onClick={() => void onRunCommand(item.command)}
            className="rounded-full border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {item.label}
          </button>
        ))}
      </div>
    </section>
  );
}
