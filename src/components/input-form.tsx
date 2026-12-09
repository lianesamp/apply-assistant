"use client";

import { useState, useEffect, useCallback } from "react";
import type { MatchAnalysis } from "@/lib/schemas";
import { analysisInputSchema } from "@/lib/schemas";
import { charCount } from "@/lib/validators";
import {
  MAX_JOB_OFFER_LENGTH,
  MAX_CV_LENGTH,
  LANGUAGES,
  LANGUAGE_LABELS,
  TONES,
  TONE_LABELS,
  type Language,
  type Tone,
} from "@/lib/constants";
import { addHistoryEntry } from "@/lib/history";
import { Spinner } from "./ui/spinner";
import { ErrorMessage } from "./ui/error-message";

const CV_STORAGE_KEY = "apply-assistant-cv";

/**
 * INPUT FORM COMPONENT
 *
 * ACCESSIBILITY:
 * - Every <textarea> and <select> has an associated <label> (via htmlFor/id)
 * - Character counters use aria-live="polite" so screen readers announce changes
 *   without interrupting the user
 * - The submit button is disabled during loading with aria-disabled
 * - Error messages use role="alert" (in the ErrorMessage component)
 * - All interactive elements are keyboard-navigable (native HTML handles this)
 *
 * STATE MANAGEMENT:
 * - CV is persisted in localStorage so you don't have to paste it every time
 * - Form state is local React state (no need for a global store for a single page)
 * - Analysis result is lifted up to the parent via onAnalysisComplete callback
 */

interface InputFormProps {
  onAnalysisComplete: (
    analysis: MatchAnalysis,
    jobOffer: string,
    cv: string,
    language: Language,
    tone: Tone,
  ) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

export function InputForm({ onAnalysisComplete, isLoading, setIsLoading }: InputFormProps) {
  const [jobOffer, setJobOffer] = useState("");
  const [cv, setCv] = useState("");
  const [language, setLanguage] = useState<Language>("es");
  const [tone, setTone] = useState<Tone>("formal");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Load CV from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(CV_STORAGE_KEY);
    if (saved) setCv(saved);
  }, []);

  // Save CV to localStorage whenever it changes (debounced by React batching)
  useEffect(() => {
    if (cv) {
      localStorage.setItem(CV_STORAGE_KEY, cv);
    } else {
      localStorage.removeItem(CV_STORAGE_KEY);
    }
  }, [cv]);

  function handleClearCv() {
    setCv("");
    localStorage.removeItem(CV_STORAGE_KEY);
  }

  const jobOfferCount = charCount(jobOffer, MAX_JOB_OFFER_LENGTH);
  const cvCount = charCount(cv, MAX_CV_LENGTH);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    // Client-side validation (fast feedback)
    const validation = analysisInputSchema.safeParse({ jobOffer, cv, language, tone });
    if (!validation.success) {
      const errors: Record<string, string> = {};
      for (const issue of validation.error.issues) {
        const field = issue.path.join(".");
        if (!errors[field]) errors[field] = issue.message;
      }
      setFieldErrors(errors);
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobOffer, cv, language, tone }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        if (res.status === 429) {
          const retryAfter = data?.retryAfterSeconds ?? 60;
          setError(`Too many requests. Please wait ${retryAfter} seconds and try again.`);
        } else if (res.status === 400 && data?.fields) {
          setFieldErrors(data.fields);
        } else {
          setError(data?.error ?? `Server error (${res.status}). Please try again.`);
        }
        return;
      }

      const analysis: MatchAnalysis = await res.json();

      // Add to history
      addHistoryEntry({
        id: crypto.randomUUID(),
        role: analysis.jobDetails.role,
        company: analysis.jobDetails.company,
        score: analysis.score,
        date: new Date().toISOString().split("T")[0],
      });

      // Notify the history panel to refresh
      window.dispatchEvent(new Event("history-updated"));

      onAnalysisComplete(analysis, jobOffer, cv, language, tone);
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  }, [jobOffer, cv, language, tone, setIsLoading, onAnalysisComplete]);

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <ErrorMessage message={error} onDismiss={() => setError(null)} />}

      {/* Job Offer */}
      <div>
        <label htmlFor="job-offer" className="mb-1 block text-sm font-medium">
          Job Offer
        </label>
        <textarea
          id="job-offer"
          value={jobOffer}
          onChange={(e) => setJobOffer(e.target.value)}
          rows={8}
          placeholder="Paste the full job offer here..."
          className="w-full rounded-lg border border-foreground/10 bg-background p-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          aria-describedby="job-offer-count"
          aria-invalid={!!fieldErrors.jobOffer}
        />
        <div className="mt-1 flex items-center justify-between text-xs">
          {fieldErrors.jobOffer && (
            <span className="text-red-600 dark:text-red-400">{fieldErrors.jobOffer}</span>
          )}
          <span
            id="job-offer-count"
            className={`ml-auto ${jobOfferCount.exceeded ? "text-red-600 dark:text-red-400" : "text-foreground/70"}`}
            aria-live="polite"
          >
            {jobOfferCount.display}
          </span>
        </div>
      </div>

      {/* CV */}
      <div>
        <div className="mb-1 flex items-center justify-between">
          <label htmlFor="cv" className="text-sm font-medium">
            Your CV <span className="font-normal text-foreground/70">(saved in browser)</span>
          </label>
          {cv && (
            <button
              type="button"
              onClick={handleClearCv}
              className="text-xs text-foreground/70 hover:text-foreground/90"
            >
              Clear saved CV
            </button>
          )}
        </div>
        <textarea
          id="cv"
          value={cv}
          onChange={(e) => setCv(e.target.value)}
          rows={8}
          placeholder="Paste your CV in Markdown or plain text..."
          className="w-full rounded-lg border border-foreground/10 bg-background p-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          aria-describedby="cv-count"
          aria-invalid={!!fieldErrors.cv}
        />
        <div className="mt-1 flex items-center justify-between text-xs">
          {fieldErrors.cv && (
            <span className="text-red-600 dark:text-red-400">{fieldErrors.cv}</span>
          )}
          <span
            id="cv-count"
            className={`ml-auto ${cvCount.exceeded ? "text-red-600 dark:text-red-400" : "text-foreground/70"}`}
            aria-live="polite"
          >
            {cvCount.display}
          </span>
        </div>
      </div>

      {/* Language + Tone row */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="language" className="mb-1 block text-sm font-medium">
            Output Language
          </label>
          <select
            id="language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as Language)}
            className="w-full rounded-lg border border-foreground/10 bg-background p-2.5 text-sm"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {LANGUAGE_LABELS[lang]}
              </option>
            ))}
          </select>
          {fieldErrors.language && (
            <span className="mt-1 block text-xs text-red-600 dark:text-red-400">
              {fieldErrors.language}
            </span>
          )}
        </div>

        <div>
          <label htmlFor="tone" className="mb-1 block text-sm font-medium">
            Tone
          </label>
          <select
            id="tone"
            value={tone}
            onChange={(e) => setTone(e.target.value as Tone)}
            className="w-full rounded-lg border border-foreground/10 bg-background p-2.5 text-sm"
          >
            {TONES.map((t) => (
              <option key={t} value={t}>
                {TONE_LABELS[t]}
              </option>
            ))}
          </select>
          {fieldErrors.tone && (
            <span className="mt-1 block text-xs text-red-600 dark:text-red-400">
              {fieldErrors.tone}
            </span>
          )}
        </div>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={isLoading}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-foreground px-6 py-3 font-medium text-background transition-colors hover:bg-foreground/90 disabled:cursor-not-allowed disabled:opacity-50"
        aria-disabled={isLoading}
      >
        {isLoading ? (
          <>
            <Spinner label="Analysing..." />
            Analysing...
          </>
        ) : (
          "Analyse Match"
        )}
      </button>
    </form>
  );
}
