"use client";

import { useState } from "react";
import type { MatchAnalysis } from "@/lib/schemas";
import type { Language, Tone } from "@/lib/constants";
import { InputForm } from "./input-form";
import { MatchAnalysisView } from "./match-analysis";
import { CoverLetter } from "./cover-letter";
import { HistoryPanel } from "./history-panel";
import { PrivacyNote } from "./privacy-note";

/**
 * APP SHELL — Client component that orchestrates the entire flow.
 *
 * FLOW:
 * 1. User fills the form and submits → analysis runs
 * 2. Analysis result is stored in state
 * 3. "Generate Cover Letter" and "Interview Prep" buttons appear
 * 4. Each feature is generated on demand to save API quota
 */

export function AppShell() {
  const [analysis, setAnalysis] = useState<MatchAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  // Store the input data so cover letter & interview prep can use it
  const [lastJobOffer, setLastJobOffer] = useState("");
  const [lastCv, setLastCv] = useState("");
  const [lastLanguage, setLastLanguage] = useState<Language>("es");
  const [lastTone, setLastTone] = useState<Tone>("formal");

  function handleAnalysisComplete(
    result: MatchAnalysis,
    jobOffer: string,
    cv: string,
    language: Language,
    tone: Tone
  ) {
    setAnalysis(result);
    setLastJobOffer(jobOffer);
    setLastCv(cv);
    setLastLanguage(language);
    setLastTone(tone);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
      {/* Main content */}
      <div className="space-y-8">
        <InputForm
          onAnalysisComplete={handleAnalysisComplete}
          isLoading={isLoading}
          setIsLoading={setIsLoading}
        />

        {analysis && (
          <>
            <hr className="border-foreground/10" />
            <MatchAnalysisView data={analysis} />

            <hr className="border-foreground/10" />

            {/* Cover letter — generated on demand */}
            <CoverLetter
              analysis={analysis}
              jobOffer={lastJobOffer}
              cv={lastCv}
              language={lastLanguage}
              tone={lastTone}
            />

            {/* Interview prep — wired in step 9 */}
            <button
              disabled
              className="rounded-lg border border-foreground/10 px-4 py-2 text-sm font-medium transition-colors hover:bg-foreground/5 disabled:cursor-not-allowed disabled:opacity-50"
              title="Coming in step 9"
            >
              Interview Prep
            </button>
          </>
        )}

        <PrivacyNote />
      </div>

      {/* Sidebar — history */}
      <aside className="order-first lg:order-last">
        <HistoryPanel />
      </aside>
    </div>
  );
}
