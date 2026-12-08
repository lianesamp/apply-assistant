"use client";

import { useState } from "react";

/**
 * A button that copies text to the clipboard.
 * Shows "Copied!" briefly after clicking.
 */
export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API can fail in insecure contexts (HTTP, not HTTPS)
      // Fallback: do nothing, the button just won't show "Copied!"
    }
  }

  return (
    <button
      onClick={handleCopy}
      className="rounded-lg border border-foreground/10 px-3 py-1.5 text-sm transition-colors hover:bg-foreground/5"
      aria-label={copied ? "Copied to clipboard" : label}
    >
      {copied ? "Copied!" : label}
    </button>
  );
}
