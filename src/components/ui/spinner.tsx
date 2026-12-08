/**
 * Accessible loading spinner.
 *
 * ACCESSIBILITY:
 * - role="status" tells screen readers this is a live status update
 * - The visually hidden text "Loading..." is announced by screen readers
 * - prefers-reduced-motion is handled globally in globals.css (animation stops)
 */
export function Spinner({ label = "Loading..." }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-2">
      <svg
        className="h-5 w-5 animate-spin text-foreground/50"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
        />
      </svg>
      <span className="sr-only">{label}</span>
    </div>
  );
}
