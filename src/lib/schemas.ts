import { z } from "zod";
import {
  MIN_INPUT_LENGTH,
  MAX_JOB_OFFER_LENGTH,
  MAX_CV_LENGTH,
  LANGUAGES,
  TONES,
} from "./constants";

// ---------------------------------------------------------------------------
// Input validation — shared by all three API routes
// ---------------------------------------------------------------------------

export const languageSchema = z.enum(LANGUAGES);
export const toneSchema = z.enum(TONES);

/**
 * Validates the user's form input before sending it to any AI route.
 * Used by both the client (for fast feedback) and the server (for security).
 */
export const analysisInputSchema = z.object({
  jobOffer: z
    .string()
    .min(MIN_INPUT_LENGTH, {
      error: `Job offer must be at least ${MIN_INPUT_LENGTH} characters`,
    })
    .max(MAX_JOB_OFFER_LENGTH, {
      error: `Job offer must be at most ${MAX_JOB_OFFER_LENGTH.toLocaleString()} characters`,
    }),
  cv: z
    .string()
    .min(MIN_INPUT_LENGTH, {
      error: `CV must be at least ${MIN_INPUT_LENGTH} characters`,
    })
    .max(MAX_CV_LENGTH, {
      error: `CV must be at most ${MAX_CV_LENGTH.toLocaleString()} characters`,
    }),
  language: languageSchema,
  tone: toneSchema,
});

/** TypeScript type inferred from the schema — no manual interface needed. */
export type AnalysisInput = z.infer<typeof analysisInputSchema>;

// ---------------------------------------------------------------------------
// Structured output schemas — these define the shape the LLM must return.
//
// The AI SDK converts Zod schemas to JSON Schema and sends them to the model
// so it knows exactly what shape to produce. The `.describe()` calls become
// field descriptions in the JSON Schema, acting as mini-instructions for the
// model on how to fill each field.
// ---------------------------------------------------------------------------

export const jobDetailsSchema = z.object({
  role: z.string().describe("Job title / role name"),
  company: z.string().describe("Company name"),
  location: z.string().describe("City, region or country"),
  workMode: z
    .string()
    .describe("One of: remote, hybrid, on-site, or unknown"),
  salary: z
    .string()
    .nullable()
    .describe("Salary range if stated in the offer, null otherwise"),
  languageRequired: z
    .string()
    .nullable()
    .describe("Language(s) required for the job, null if not stated"),
});

export type JobDetails = z.infer<typeof jobDetailsSchema>;

export const matchedSkillSchema = z.object({
  skill: z.string().describe("Name of the required skill the candidate has"),
  evidence: z
    .string()
    .describe("Direct quote or reference from the CV proving the skill"),
});

export type MatchedSkill = z.infer<typeof matchedSkillSchema>;

export const missingSkillSchema = z.object({
  skill: z
    .string()
    .describe("Name of the required skill the candidate lacks"),
  tip: z.string().describe("One short, actionable tip on how to cover this gap"),
});

export type MissingSkill = z.infer<typeof missingSkillSchema>;

export const matchAnalysisSchema = z.object({
  score: z
    .number()
    .min(0)
    .max(100)
    .describe("Match score 0-100 between the candidate and the job"),
  scoreJustification: z
    .string()
    .describe("One-line justification for the score"),
  matchedSkills: z
    .array(matchedSkillSchema)
    .describe("Required skills the candidate has, with evidence from the CV"),
  missingSkills: z
    .array(missingSkillSchema)
    .describe(
      "Required skills the candidate lacks, each with a tip to close the gap"
    ),
  niceToHaveSkills: z
    .array(z.string())
    .describe("Nice-to-have skills mentioned in the offer"),
  atsKeywords: z
    .array(z.string())
    .describe(
      "Keywords from the offer the candidate should add to their CV for ATS filters"
    ),
  jobDetails: jobDetailsSchema,
});

export type MatchAnalysis = z.infer<typeof matchAnalysisSchema>;

// ---------------------------------------------------------------------------
// Interview prep output schema
// ---------------------------------------------------------------------------

export const interviewQuestionSchema = z.object({
  question: z.string().describe("A likely interview question"),
  category: z
    .enum(["technical", "behavioral"])
    .describe("Whether the question is technical or behavioral"),
  whatTheyWant: z
    .string()
    .describe("What the interviewer wants to hear in the answer"),
  cvHint: z
    .string()
    .describe("A concrete hint from the candidate's CV to use in the answer"),
});

export type InterviewQuestion = z.infer<typeof interviewQuestionSchema>;

export const interviewPrepSchema = z.object({
  questions: z
    .array(interviewQuestionSchema)
    .length(8)
    .describe("Exactly 8 interview questions: 4 technical + 4 behavioral"),
});

export type InterviewPrep = z.infer<typeof interviewPrepSchema>;

// ---------------------------------------------------------------------------
// History — stored in localStorage, never sent to the server
// ---------------------------------------------------------------------------

export const historyEntrySchema = z.object({
  id: z.string(),
  role: z.string(),
  company: z.string(),
  score: z.number(),
  date: z.string(),
});

export type HistoryEntry = z.infer<typeof historyEntrySchema>;
