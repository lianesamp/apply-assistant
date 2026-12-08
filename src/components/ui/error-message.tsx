/**
 * Displays an error message with a red background.
 * Used for API errors, validation errors, rate limit messages, etc.
 */
export function ErrorMessage({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
    >
      <div className="flex items-start justify-between gap-2">
        <p>{message}</p>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="shrink-0 rounded p-1 hover:bg-red-100 dark:hover:bg-red-900"
            aria-label="Dismiss error"
          >
            <span aria-hidden="true">&times;</span>
          </button>
        )}
      </div>
    </div>
  );
}
