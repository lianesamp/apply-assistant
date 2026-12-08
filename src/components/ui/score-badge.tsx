import { formatScore } from "@/lib/validators";

/**
 * Displays the match score as a large colored badge.
 *
 * Color logic:
 * - 0-39: red (poor match)
 * - 40-69: yellow/amber (partial match)
 * - 70-100: green (good match)
 */
export function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 70
      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
      : score >= 40
        ? "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200"
        : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";

  return (
    <div
      className={`inline-flex items-center rounded-full px-4 py-2 text-2xl font-bold ${color}`}
      role="status"
      aria-label={`Match score: ${formatScore(score)}`}
    >
      {formatScore(score)}
    </div>
  );
}
