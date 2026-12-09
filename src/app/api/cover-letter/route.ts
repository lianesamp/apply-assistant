import { streamText } from "ai";
import { getModel } from "@/lib/model";
import { validateInput } from "@/lib/validators";
import { matchAnalysisSchema } from "@/lib/schemas";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import {
  buildCoverLetterPrompt,
  buildCoverLetterUserMessage,
} from "@/lib/prompts/cover-letter";

/**
 * POST /api/cover-letter
 *
 * Generates a cover letter using STREAMING.
 *
 * HOW STREAMING WORKS IN THIS ROUTE:
 *
 * 1. The client sends the job offer, CV, language, tone, AND the analysis result.
 * 2. We call `streamText` — this starts the model generating immediately and
 *    returns a stream object (not a promise that resolves when done).
 * 3. We call `result.toTextStreamResponse()` which converts the AI SDK's
 *    internal stream into a standard HTTP Response with `Transfer-Encoding: chunked`.
 * 4. The browser receives text chunks as the model generates them.
 * 5. On the client, we read the stream with `response.body.getReader()`.
 *
 * WHY NOT useChat?
 * `useChat` is designed for multi-turn chat conversations. Our cover letter is
 * a single generation (one prompt → one response), so we use a plain fetch +
 * ReadableStream reader on the client. Simpler and more explicit.
 *
 * maxDuration: Tells Vercel's serverless runtime to allow this function to run
 * longer than the default 10s. Streaming responses can take 20-40s for a full
 * cover letter on a free-tier model.
 */

// Must be a static literal — Next.js parses this at compile time, not runtime.
export const maxDuration = 60;

export async function POST(request: Request) {
  // 1. Rate limit
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rateCheck = await checkRateLimit(ip);
  if (!rateCheck.allowed) {
    return rateLimitResponse(rateCheck.retryAfterSeconds);
  }

  // 2. Parse body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON in request body" },
      { status: 400 }
    );
  }

  // The body includes the standard input fields + the analysis result
  const { analysis: rawAnalysis, ...inputFields } = body as Record<
    string,
    unknown
  >;

  // 3. Validate the input fields
  const validation = validateInput(inputFields);
  if (!validation.success) {
    return Response.json(
      { error: "Validation failed", fields: validation.errors },
      { status: 400 }
    );
  }

  // 4. Validate the analysis result
  const analysisResult = matchAnalysisSchema.safeParse(rawAnalysis);
  if (!analysisResult.success) {
    return Response.json(
      { error: "Invalid analysis data. Please run the analysis first." },
      { status: 400 }
    );
  }

  const { jobOffer, cv, language, tone } = validation.data;
  const analysis = analysisResult.data;

  // 5. Stream the cover letter
  try {
    const result = streamText({
      model: getModel(),
      instructions: buildCoverLetterPrompt(language, tone),
      prompt: buildCoverLetterUserMessage(jobOffer, cv, analysis),
      temperature: 0.5,
      // AbortSignal: if the client disconnects (Stop button), the model
      // generation stops and we stop paying for tokens.
      abortSignal: request.signal,
    });

    return result.toTextStreamResponse();
  } catch (error) {
    console.error("[cover-letter] Stream error:", error);

    const message = error instanceof Error ? error.message : "Unknown error";

    if (message.includes("429") || message.includes("quota")) {
      return Response.json(
        {
          error:
            "AI quota exceeded. The free tier has a limited number of requests. Please wait a few minutes.",
        },
        { status: 429 }
      );
    }

    return Response.json(
      { error: "Something went wrong while generating the cover letter." },
      { status: 500 }
    );
  }
}
