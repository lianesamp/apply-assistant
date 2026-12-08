"use client";

import { useState, useCallback, useRef } from "react";
import type { MatchAnalysis } from "@/lib/schemas";
import type { Language, Tone } from "@/lib/constants";
import { Spinner } from "./ui/spinner";
import { CopyButton } from "./ui/copy-button";
import { ErrorMessage } from "./ui/error-message";

/**
 * COVER LETTER COMPONENT — Streaming UI
 *
 * HOW STREAMING WORKS ON THE CLIENT:
 *
 * 1. We fetch `/api/cover-letter` with the job offer, CV, and analysis result.
 * 2. The response is a stream (Transfer-Encoding: chunked), not a JSON blob.
 * 3. We read it with `response.body.getReader()` and a `TextDecoder`.
 * 4. Each chunk is appended to the displayed text, so the user sees it grow.
 *
 * STOP BUTTON:
 * We use an `AbortController` to cancel the fetch. When the user clicks Stop:
 * - `controller.abort()` is called
 * - The browser cancels the HTTP connection
 * - The server receives the abort signal and stops the model generation
 * - We stop paying for tokens the model hasn't generated yet
 *
 * ACCESSIBILITY — aria-live FOR STREAMING:
 * The streaming text container uses `aria-live="polite"`. This tells screen
 * readers to announce new content, but politely (wait for the user to pause).
 * We DON'T use "assertive" because that would interrupt every few milliseconds
 * as new tokens arrive — that would be unusable. With "polite", the screen
 * reader announces a summary when the stream pauses or ends.
 */

interface CoverLetterProps {
  analysis: MatchAnalysis;
  jobOffer: string;
  cv: string;
  language: Language;
  tone: Tone;
}

export function CoverLetter({
  analysis,
  jobOffer,
  cv,
  language,
  tone,
}: CoverLetterProps) {
  const [text, setText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleGenerate = useCallback(async () => {
    setText("");
    setError(null);
    setIsDone(false);
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch("/api/cover-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobOffer, cv, language, tone, analysis }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? `Error ${res.status}. Please try again.`);
        setIsStreaming(false);
        return;
      }

      // Read the stream chunk by chunk
      const reader = res.body?.getReader();
      if (!reader) {
        setError("Streaming is not supported in this browser.");
        setIsStreaming(false);
        return;
      }

      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        accumulated += chunk;
        setText(accumulated);
      }

      setIsDone(true);
    } catch (err) {
      // AbortError is expected when the user clicks Stop
      if (err instanceof DOMException && err.name === "AbortError") {
        setIsDone(true); // Show copy button for partial text
      } else {
        setError("Network error. Check your connection and try again.");
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  }, [jobOffer, cv, language, tone, analysis]);

  const handleStop = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  // Not yet generated — show the Generate button
  if (!isStreaming && !text && !error) {
    return (
      <button
        onClick={handleGenerate}
        className="rounded-lg border border-foreground/10 px-4 py-2 text-sm font-medium transition-colors hover:bg-foreground/5"
      >
        Generate Cover Letter
      </button>
    );
  }

  return (
    <section aria-labelledby="cover-letter-heading" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 id="cover-letter-heading" className="text-xl font-semibold">
          Cover Letter
        </h2>
        <div className="flex items-center gap-2">
          {isStreaming && (
            <button
              onClick={handleStop}
              className="rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-700 transition-colors hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950"
            >
              Stop
            </button>
          )}
          {isDone && text && <CopyButton text={text} label="Copy letter" />}
          {isDone && (
            <button
              onClick={handleGenerate}
              className="rounded-lg border border-foreground/10 px-3 py-1.5 text-sm transition-colors hover:bg-foreground/5"
            >
              Regenerate
            </button>
          )}
        </div>
      </div>

      {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}

      {(text || isStreaming) && (
        <div
          className="rounded-lg border border-foreground/10 bg-foreground/[0.02] p-4"
          aria-live="polite"
          aria-atomic="false"
        >
          {isStreaming && !text && <Spinner label="Generating cover letter..." />}
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{text}</p>
          {isStreaming && text && (
            <span className="inline-block h-4 w-1 animate-pulse bg-foreground/50" aria-hidden="true" />
          )}
        </div>
      )}
    </section>
  );
}
