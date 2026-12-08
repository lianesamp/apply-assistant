/**
 * Short privacy notice displayed at the bottom of the page.
 * Explains that data stays in the browser and is not stored on the server.
 */
export function PrivacyNote() {
  return (
    <aside
      aria-label="Privacy notice"
      className="rounded-lg border border-foreground/10 bg-foreground/[0.02] p-4 text-sm text-foreground/60"
    >
      <h2 className="font-medium text-foreground/80">Privacy</h2>
      <p className="mt-1">
        Your CV and job offers are sent to Google Gemini for analysis but are{" "}
        <strong>not stored on our server and not logged</strong>. Your CV is
        saved only in your browser&apos;s localStorage — it never leaves your
        device unless you submit an analysis. You can clear it at any time.
        History is also stored locally in your browser.
      </p>
    </aside>
  );
}
