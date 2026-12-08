"use client";

import { useState, useEffect } from "react";
import { getHistory, clearHistory } from "@/lib/history";
import type { HistoryEntry } from "@/lib/schemas";
import { formatScore } from "@/lib/validators";

/**
 * Sidebar-style panel showing past analyses from localStorage.
 * Displays role, company, score, and date for each entry.
 */
export function HistoryPanel() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);

  // Load history on mount (client-only since localStorage)
  useEffect(() => {
    setEntries(getHistory());
  }, []);

  // Listen for custom event so the panel updates after a new analysis
  useEffect(() => {
    function handleUpdate() {
      setEntries(getHistory());
    }
    window.addEventListener("history-updated", handleUpdate);
    return () => window.removeEventListener("history-updated", handleUpdate);
  }, []);

  if (entries.length === 0) {
    return (
      <div className="text-sm text-foreground/50">
        No previous analyses yet.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">History</h2>
        <button
          onClick={() => {
            clearHistory();
            setEntries([]);
          }}
          className="text-xs text-foreground/50 hover:text-foreground/80"
        >
          Clear all
        </button>
      </div>
      <ul className="space-y-2">
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="rounded-lg border border-foreground/10 p-3 text-sm"
          >
            <div className="font-medium">{entry.role}</div>
            <div className="text-foreground/60">{entry.company}</div>
            <div className="mt-1 flex items-center justify-between">
              <span className="font-mono text-xs">{formatScore(entry.score)}</span>
              <span className="text-xs text-foreground/40">{entry.date}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
