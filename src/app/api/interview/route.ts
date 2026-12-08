import { generateText, Output } from "ai";
import { getModel } from "@/lib/model";
import { validateInput } from "@/lib/validators";
import { matchAnalysisSchema, interviewPrepSchema } from "@/lib/schemas";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import {
  buildInterviewPrepPrompt,
  buildInterviewPrepUserMessage,
} from "@/lib/prompts/interview-prep";

/**
 * POST /api/interview
 *
 * Generates 8 interview questions (structured output, not streaming).
 *
 * Same pattern as /api/analyze: `generateText` with `Output.object`.
 * This route receives the analysis result so the model can tailor questions
 * to the matched/missing skills.
 */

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

  const { analysis: rawAnalysis, ...inputFields } = body as Record<
    string,
    unknown
  >;

  // 3. Validate input fields
  const validation = validateInput(inputFields);
  if (!validation.success) {
    return Response.json(
      { error: "Validation failed", fields: validation.errors },
      { status: 400 }
    );
  }

  // 4. Validate analysis result
  const analysisResult = matchAnalysisSchema.safeParse(rawAnalysis);
  if (!analysisResult.success) {
    return Response.json(
      { error: "Invalid analysis data. Please run the analysis first." },
      { status: 400 }
    );
  }

  const { jobOffer, cv, language } = validation.data;
  const analysis = analysisResult.data;

  // 5. Generate interview questions
  try {
    const { output } = await generateText({
      model: getModel(),
      instructions: buildInterviewPrepPrompt(language),
      prompt: buildInterviewPrepUserMessage(jobOffer, cv, analysis),
      output: Output.object({ schema: interviewPrepSchema }),
      temperature: 0.3,
    });

    if (!output) {
      return Response.json(
        { error: "The AI model returned an invalid response. Please try again." },
        { status: 500 }
      );
    }

    return Response.json(output);
  } catch (error) {
    console.error("[interview] Model error:", error);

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
      { error: "Something went wrong generating interview questions." },
      { status: 500 }
    );
  }
}
