import { historyEntrySchema, type HistoryEntry } from "./schemas";

const HISTORY_KEY = "apply-assistant-history";
const MAX_ENTRIES = 20;

/**
 * localStorage CRUD for analysis history.
 *
 * WHY localStorage?
 * - The CV and analysis history are private data — they never leave the browser
 * - No server storage means no GDPR data deletion requests
 * - Simple, no backend needed
 *
 * DEFENSIVE PARSING:
 * We validate every entry through Zod when loading. If localStorage contains
 * corrupt data (manual edit, old version), invalid entries are silently dropped
 * instead of crashing the app.
 */

export function getHistory(): HistoryEntry[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    // Validate each entry, discard invalid ones
    return parsed
      .map((entry) => historyEntrySchema.safeParse(entry))
      .filter((r) => r.success)
      .map((r) => r.data as HistoryEntry);
  } catch {
    return [];
  }
}

export function addHistoryEntry(entry: HistoryEntry): void {
  if (typeof window === "undefined") return;

  const history = getHistory();
  // Prepend new entry, keep max N
  const updated = [entry, ...history].slice(0, MAX_ENTRIES);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
}

export function clearHistory(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(HISTORY_KEY);
}
