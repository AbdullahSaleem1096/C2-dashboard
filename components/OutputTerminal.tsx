"use client";

import type { CommandHistoryEntry } from "@/lib/types";

interface OutputTerminalProps {
  entries: CommandHistoryEntry[];
  loading: boolean;
}

export function OutputTerminal({ entries, loading }: OutputTerminalProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-zinc-800 bg-zinc-950">
      <div className="border-b border-zinc-800 px-4 py-3">
        <p className="text-sm font-medium text-zinc-200">Command Output</p>
        <p className="text-xs text-zinc-500">
          Results from the selected device appear below.
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 font-mono text-sm">
        {entries.length === 0 ? (
          <p className="text-zinc-500">
            Run a command or capture a screenshot to see output here.
          </p>
        ) : (
          <div className="space-y-4">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3"
              >
                <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                  <span>{new Date(entry.timestamp).toLocaleString()}</span>
                  <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-zinc-300">
                    {entry.command}
                  </span>
                  <span
                    className={
                      entry.success ? "text-emerald-400" : "text-rose-400"
                    }
                  >
                    {entry.success ? "success" : "failed"}
                  </span>
                </div>

                {entry.isScreenshot && entry.screenshotBase64 ? (
                  <div className="space-y-3">
                    <img
                      src={`data:image/bmp;base64,${entry.screenshotBase64}`}
                      alt="Remote screenshot"
                      className="max-h-[420px] rounded-lg border border-zinc-700"
                    />
                    <p className="text-zinc-400">{entry.output}</p>
                  </div>
                ) : (
                  <pre className="whitespace-pre-wrap break-words text-zinc-200">
                    {entry.output}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}

        {loading ? (
          <p className="mt-4 animate-pulse text-zinc-500">
            Waiting for remote response...
          </p>
        ) : null}
      </div>
    </div>
  );
}
