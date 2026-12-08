import type { MatchAnalysis } from "@/lib/schemas";
import { ScoreBadge } from "./ui/score-badge";

/**
 * Displays the structured match analysis result.
 *
 * ACCESSIBILITY NOTES:
 * - Uses semantic HTML: headings (<h2>, <h3>), lists (<ul>), <section>
 * - Score badge has aria-label for screen readers
 * - Sections are wrapped in <section> with aria-labelledby for navigation
 * - Color is never the only indicator — text labels accompany colored badges
 */
export function MatchAnalysisView({ data }: { data: MatchAnalysis }) {
  return (
    <div className="space-y-6">
      {/* Score */}
      <section aria-labelledby="score-heading">
        <h2 id="score-heading" className="text-xl font-semibold mb-2">
          Match Score
        </h2>
        <div className="flex items-center gap-3">
          <ScoreBadge score={data.score} />
          <p className="text-foreground/70">{data.scoreJustification}</p>
        </div>
      </section>

      {/* Job Details */}
      <section aria-labelledby="details-heading">
        <h2 id="details-heading" className="text-xl font-semibold mb-2">
          Job Details
        </h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="font-medium">Role</dt>
          <dd>{data.jobDetails.role}</dd>
          <dt className="font-medium">Company</dt>
          <dd>{data.jobDetails.company}</dd>
          <dt className="font-medium">Location</dt>
          <dd>{data.jobDetails.location}</dd>
          <dt className="font-medium">Work Mode</dt>
          <dd className="capitalize">{data.jobDetails.workMode}</dd>
          {data.jobDetails.salary && (
            <>
              <dt className="font-medium">Salary</dt>
              <dd>{data.jobDetails.salary}</dd>
            </>
          )}
          {data.jobDetails.languageRequired && (
            <>
              <dt className="font-medium">Language</dt>
              <dd>{data.jobDetails.languageRequired}</dd>
            </>
          )}
        </dl>
      </section>

      {/* Matched Skills */}
      {data.matchedSkills.length > 0 && (
        <section aria-labelledby="matched-heading">
          <h2 id="matched-heading" className="text-xl font-semibold mb-2">
            Skills You Have
          </h2>
          <ul className="space-y-2">
            {data.matchedSkills.map((skill) => (
              <li
                key={skill.skill}
                className="rounded-lg border border-green-200 bg-green-50 p-3 dark:border-green-800 dark:bg-green-950"
              >
                <span className="font-medium">{skill.skill}</span>
                <p className="mt-1 text-sm text-foreground/70">
                  {skill.evidence}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Missing Skills */}
      {data.missingSkills.length > 0 && (
        <section aria-labelledby="missing-heading">
          <h2 id="missing-heading" className="text-xl font-semibold mb-2">
            Skills to Improve
          </h2>
          <ul className="space-y-2">
            {data.missingSkills.map((skill) => (
              <li
                key={skill.skill}
                className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950"
              >
                <span className="font-medium">{skill.skill}</span>
                <p className="mt-1 text-sm text-foreground/70">
                  💡 {skill.tip}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Nice-to-Have Skills */}
      {data.niceToHaveSkills.length > 0 && (
        <section aria-labelledby="nice-heading">
          <h2 id="nice-heading" className="text-xl font-semibold mb-2">
            Nice to Have
          </h2>
          <div className="flex flex-wrap gap-2">
            {data.niceToHaveSkills.map((skill) => (
              <span
                key={skill}
                className="rounded-full bg-foreground/5 px-3 py-1 text-sm"
              >
                {skill}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* ATS Keywords */}
      {data.atsKeywords.length > 0 && (
        <section aria-labelledby="ats-heading">
          <h2 id="ats-heading" className="text-xl font-semibold mb-2">
            ATS Keywords to Add
          </h2>
          <p className="text-sm text-foreground/70 mb-2">
            Add these keywords to your CV so Applicant Tracking Systems don't
            filter you out.
          </p>
          <div className="flex flex-wrap gap-2">
            {data.atsKeywords.map((keyword) => (
              <span
                key={keyword}
                className="rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-800 dark:bg-blue-900 dark:text-blue-200"
              >
                {keyword}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
