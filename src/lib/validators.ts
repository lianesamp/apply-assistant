import { analysisInputSchema, type AnalysisInput } from "./schemas";

/**
 * Shared input validation helper used by all three API routes.
 *
 * Parses the raw request body against the analysisInputSchema and returns
 * either the validated data or an object with error messages.
 *
 * Why a helper instead of calling schema.safeParse() inline in each route?
 * - Consistent error format across all routes
 * - Single place to change validation logic
 * - Easy to unit-test in isolation
 */
export function validateInput(body: unknown):
  | { success: true; data: AnalysisInput }
  | { success: false; errors: Record<string, string> } {
  const result = analysisInputSchema.safeParse(body);

  if (result.success) {
    return { success: true, data: result.data };
  }

  // Convert Zod's flat issue list into a simple field → message map.
  // Each route can return this directly as a JSON error response.
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const field = issue.path.join(".");
    // Keep the first error per field (most relevant).
    if (!errors[field]) {
      errors[field] = issue.message;
    }
  }

  return { success: false, errors };
}

/**
 * Formats a match score for display.
 * Returns "85%" for 85, "0%" for 0, etc.
 */
export function formatScore(score: number): string {
  return `${Math.round(Math.max(0, Math.min(100, score)))}%`;
}

/**
 * Formats a number with comma thousands separators.
 *
 * We avoid `toLocaleString()` because the server and browser may have
 * different default locales (e.g. "en-US" → "15,000" vs "de-DE" → "15.000").
 * That mismatch causes a React hydration error:
 *   "Text content did not match. Server: '15.000' Client: '15,000'"
 *
 * A manual formatter always produces commas, regardless of the runtime locale.
 */
function formatNumber(n: number): string {
  const str = String(n);
  const parts: string[] = [];
  for (let i = str.length; i > 0; i -= 3) {
    parts.unshift(str.slice(Math.max(0, i - 3), i));
  }
  return parts.join(",");
}

/**
 * Returns the character count and whether it exceeds the limit.
 * Used by the UI to show "1,234 / 15,000" with a red warning.
 */
export function charCount(
  text: string,
  max: number
): { count: number; exceeded: boolean; display: string } {
  const count = text.length;
  return {
    count,
    exceeded: count > max,
    display: `${formatNumber(count)} / ${formatNumber(max)}`,
  };
}
