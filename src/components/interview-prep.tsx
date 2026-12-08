"use client";

import { useState, useCallback } from "react";
import type { MatchAnalysis, InterviewPrep } from "@/lib/schemas";
import type { Language, Tone } from "@/lib/constants";
import { Spinner } from "./ui/spinner";
import { ErrorMessage } from "./ui/error-message";

interface InterviewPrepProps {
  analysis: MatchAnalysis;
  jobOffer: string;
  cv: string;
  language: Language;
  tone: Tone;
}

export function InterviewPrepView({
  analysis,
  jobOffer,
  cv,
  language,
  tone,
}: InterviewPrepProps) {
  const [data, setData] = useState<InterviewPrep | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = useCallback(async () => {
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobOffer, cv, language, tone, analysis }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        if (res.status === 429) {
          const retryAfter = body?.retryAfterSeconds ?? 60;
          setError(`Too many requests. Please wait ${retryAfter} seconds.`);
        } else {
          setError(body?.error ?? `Error ${res.status}. Please try again.`);
        }
        return;
      }

      const result: InterviewPrep = await res.json();
      setData(result);
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  }, [jobOffer, cv, language, tone, analysis]);

  // Not yet generated — show the button
  if (!data && !isLoading && !error) {
    return (
      <button
        onClick={handleGenerate}
        className="rounded-lg border border-foreground/10 px-4 py-2 text-sm font-medium transition-colors hover:bg-foreground/5"
      >
        Interview Prep
      </button>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-4">
        <Spinner label="Generating interview questions..." />
        <span className="text-sm text-foreground/60">Generating interview questions...</span>
      </div>
    );
  }

  return (
    <section aria-labelledby="interview-heading" className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 id="interview-heading" className="text-xl font-semibold">
          Interview Prep
        </h2>
        <button
          onClick={handleGenerate}
          className="rounded-lg border border-foreground/10 px-3 py-1.5 text-sm transition-colors hover:bg-foreground/5"
        >
          Regenerate
        </button>
      </div>

      {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}

      {data && (
        <ol className="space-y-4">
          {data.questions.map((q, i) => (
            <li
              key={i}
              className="rounded-lg border border-foreground/10 p-4"
            >
              <div className="mb-2 flex items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    q.category === "technical"
                      ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                      : "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
                  }`}
                >
                  {q.category}
                </span>
                <span className="text-xs text-foreground/40">#{i + 1}</span>
              </div>

              <p className="font-medium">{q.question}</p>

              <div className="mt-3 space-y-2 text-sm">
                <div>
                  <span className="font-medium text-foreground/70">What they want to hear: </span>
                  <span className="text-foreground/60">{q.whatTheyWant}</span>
                </div>
                <div>
                  <span className="font-medium text-foreground/70">From your CV: </span>
                  <span className="text-foreground/60">{q.cvHint}</span>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
