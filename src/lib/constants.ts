/**
 * Application-wide constants.
 *
 * MODEL_ID: The Gemini model used for all AI calls.
 * - Defaults to "gemini-3.8-flash" (the latest Flash model: fast, cheap, good enough).
 * - Overridable via the AI_MODEL_ID env var so you can test other models without
 *   changing code (e.g. gemini-2.5-pro for better quality at higher cost).
 */
export const MODEL_ID = process.env.AI_MODEL_ID ?? "gemini-3.8-flash";

/** Max character length for the job offer textarea. */
export const MAX_JOB_OFFER_LENGTH = 15_000;

/** Max character length for the CV textarea. */
export const MAX_CV_LENGTH = 15_000;

/** Min character length for meaningful input. */
export const MIN_INPUT_LENGTH = 50;

/** Supported output languages. */
export const LANGUAGES = ["es", "en", "pt"] as const;
export type Language = (typeof LANGUAGES)[number];

/** Label map for displaying language names. */
export const LANGUAGE_LABELS: Record<Language, string> = {
  es: "Spanish",
  en: "English",
  pt: "Portuguese",
};

/** Supported tones. */
export const TONES = ["formal", "friendly"] as const;
export type Tone = (typeof TONES)[number];

/** Label map for displaying tone names. */
export const TONE_LABELS: Record<Tone, string> = {
  formal: "Formal",
  friendly: "Friendly",
};

/**
 * Max duration in seconds for streaming routes (cover letter).
 * Next.js/Vercel will kill the function after this. The default on Vercel's
 * free tier is 10s for serverless; we bump it to 60s for streaming.
 */
export const STREAM_MAX_DURATION = 60;
