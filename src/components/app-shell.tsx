"use client";

import { useState } from "react";
import type { MatchAnalysis } from "@/lib/schemas";
import { InputForm } from "./input-form";
import { MatchAnalysisView } from "./match-analysis";
import { HistoryPanel } from "./history-panel";
import { PrivacyNote } from "./privacy-note";

/**
 * APP SHELL — Client component that orchestrates the entire flow.
 *
 * WHY A SEPARATE CLIENT COMPONENT?
 * In Next.js App Router, `page.tsx` can be a Server Component (better performance,
 * no JS shipped to the client for static parts). We keep the page as a Server
 * Component for the <h1> and metadata, and use this Client Component for
 * interactive state.
 *
 * "use client" at the top tells Next.js this component (and its children) needs
 * to be hydrated in the browser. Without it, useState/useEffect would fail.
 *
 * FLOW:
 * 1. User fills the form and submits → analysis runs
 * 2. Analysis result is stored in state
 * 3. "Generate Cover Letter" and "Interview Prep" buttons appear (steps 8-9)
 * 4. Each feature is generated on demand to save API quota
 */

export function AppShell() {
  const [analysis, setAnalysis] = useState<MatchAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  // Store the input data so cover letter & interview prep can use it
  const [lastJobOffer, setLastJobOffer] = useState("");
  const [lastCv, setLastCv] = useState("");

  function handleAnalysisComplete(result: MatchAnalysis, jobOffer: string, cv: string) {
    setAnalysis(result);
    setLastJobOffer(jobOffer);
    setLastCv(cv);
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

            {/* Cover letter and interview prep buttons — wired in steps 8-9 */}
            <div className="flex flex-wrap gap-3">
              <button
                disabled
                className="rounded-lg border border-foreground/10 px-4 py-2 text-sm font-medium transition-colors hover:bg-foreground/5 disabled:cursor-not-allowed disabled:opacity-50"
                title="Coming in step 8"
              >
                Generate Cover Letter
              </button>
              <button
                disabled
                className="rounded-lg border border-foreground/10 px-4 py-2 text-sm font-medium transition-colors hover:bg-foreground/5 disabled:cursor-not-allowed disabled:opacity-50"
                title="Coming in step 9"
              >
                Interview Prep
              </button>
            </div>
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
