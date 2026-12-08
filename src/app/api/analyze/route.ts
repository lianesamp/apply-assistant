import { generateText, Output } from "ai";
import { getModel } from "@/lib/model";
import { matchAnalysisSchema } from "@/lib/schemas";
import { validateInput } from "@/lib/validators";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import {
  buildMatchAnalysisPrompt,
  buildMatchAnalysisUserMessage,
} from "@/lib/prompts/match-analysis";

/**
 * POST /api/analyze
 *
 * Receives a job offer + CV, returns a structured match analysis.
 *
 * HOW THIS ROUTE WORKS (step by step):
 *
 * 1. Rate limit check — reject with 429 if exceeded
 * 2. Parse & validate input with the shared validator (Zod)
 * 3. Build the system prompt and user message
 * 4. Call `generateText` with `Output.object({ schema })` — this tells the
 *    AI SDK to instruct the model to return JSON matching our Zod schema,
 *    and validates the response automatically
 * 5. Return the validated, typed result as JSON
 *
 * WHY `generateText` AND NOT `streamText`?
 * Structured output needs the full JSON before it can be validated. You can't
 * validate a half-received JSON object. So we wait for the complete response.
 * The cover letter route will use `streamText` for streaming text.
 *
 * ERROR HANDLING:
 * - Invalid input → 400 with field-level error messages
 * - Rate limited → 429 with Retry-After header
 * - Model error (quota, network, bad output) → 500 with a user-friendly message
 */

export async function POST(request: Request) {
  // 1. Rate limit
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const rateCheck = await checkRateLimit(ip);
  if (!rateCheck.allowed) {
    return rateLimitResponse(rateCheck.retryAfterSeconds);
  }

  // 2. Validate input
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON in request body" },
      { status: 400 }
    );
  }

  const validation = validateInput(body);
  if (!validation.success) {
    return Response.json(
      { error: "Validation failed", fields: validation.errors },
      { status: 400 }
    );
  }

  const { jobOffer, cv, language } = validation.data;

  // 3. Call the model with structured output
  try {
    const { output } = await generateText({
      model: getModel(),
      instructions: buildMatchAnalysisPrompt(language),
      prompt: buildMatchAnalysisUserMessage(jobOffer, cv),
      output: Output.object({ schema: matchAnalysisSchema }),
      temperature: 0.2,
    });

    // `output` is typed as MatchAnalysis | undefined.
    // undefined means the model returned something that didn't match the schema
    // even after retries.
    if (!output) {
      return Response.json(
        { error: "The AI model returned an invalid response. Please try again." },
        { status: 500 }
      );
    }

    return Response.json(output);
  } catch (error) {
    console.error("[analyze] Model error:", error);

    // Check for quota/rate limit errors from Gemini itself
    const message =
      error instanceof Error ? error.message : "Unknown error";

    if (message.includes("429") || message.includes("quota")) {
      return Response.json(
        {
          error:
            "AI quota exceeded. The free tier has a limited number of requests. Please wait a few minutes and try again.",
        },
        { status: 429 }
      );
    }

    return Response.json(
      { error: "Something went wrong while analysing. Please try again." },
      { status: 500 }
    );
  }
}
