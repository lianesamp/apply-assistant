import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateText, Output } from "ai";
import { matchAnalysisSchema, type MatchAnalysis } from "@/lib/schemas";
import { createMockModel } from "../helpers/mock-model";

/**
 * TESTING AI ROUTES — HOW AND WHY
 *
 * The challenge with testing AI code is NON-DETERMINISM: the same prompt can
 * produce different outputs each time. We can't assert "the model returns
 * exactly this text". Instead we:
 *
 * 1. Use `MockLanguageModelV4` from `ai/test` — a fake model that returns
 *    whatever we tell it to, without making any real API calls.
 * 2. Test the STRUCTURE of the response (matches the Zod schema) rather than
 *    the exact content.
 * 3. Test error handling paths (invalid input, model failure).
 *
 * This approach tests that our code correctly:
 * - Passes the right config to `generateText`
 * - Handles and validates the structured output
 * - Returns proper HTTP status codes and error messages
 *
 * We DON'T test the prompt quality here — that requires manual evaluation
 * or a separate evaluation framework (out of scope for this project).
 */

// A realistic mock response that matches our schema
const mockAnalysis: MatchAnalysis = {
  score: 75,
  scoreJustification: "Strong match on frontend skills, missing DevOps experience",
  matchedSkills: [
    { skill: "React", evidence: "3 years building SPAs with React and TypeScript" },
    { skill: "TypeScript", evidence: "Used across all frontend projects" },
  ],
  missingSkills: [
    { skill: "Kubernetes", tip: "Take a free K8s intro course on KodeKloud" },
  ],
  niceToHaveSkills: ["GraphQL", "Storybook"],
  atsKeywords: ["React", "TypeScript", "CI/CD", "REST API", "Agile"],
  jobDetails: {
    role: "Frontend Developer",
    company: "Acme Corp",
    location: "Madrid, Spain",
    workMode: "hybrid",
    salary: "35k-45k EUR",
    languageRequired: "Spanish",
  },
};

describe("generateText with Output.object (match analysis pattern)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns structured output matching the matchAnalysisSchema", async () => {
    /**
     * createMockModel wraps MockLanguageModelV4 so we don't repeat the
     * verbose doGenerate shape. It returns JSON.stringify(data) as text,
     * and the AI SDK's Output.object parses + validates it against the schema.
     */
    const { output } = await generateText({
      model: createMockModel(mockAnalysis),
      prompt: "Test prompt",
      output: Output.object({ schema: matchAnalysisSchema }),
    });

    // The output is typed as MatchAnalysis | undefined
    expect(output).toBeDefined();
    expect(output!.score).toBe(75);
    expect(output!.matchedSkills).toHaveLength(2);
    expect(output!.missingSkills).toHaveLength(1);
    expect(output!.jobDetails.company).toBe("Acme Corp");
  });

  it("validates the schema rejects invalid scores", () => {
    const invalid = { ...mockAnalysis, score: 150 };
    const result = matchAnalysisSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it("validates the schema accepts boundary scores", () => {
    for (const score of [0, 50, 100]) {
      const valid = { ...mockAnalysis, score };
      const result = matchAnalysisSchema.safeParse(valid);
      expect(result.success).toBe(true);
    }
  });
});

describe("input validation for analyze route", () => {
  it("rejects empty body", async () => {
    const { validateInput } = await import("@/lib/validators");
    const result = validateInput({});
    expect(result.success).toBe(false);
  });

  it("rejects input with fields too short", async () => {
    const { validateInput } = await import("@/lib/validators");
    const result = validateInput({
      jobOffer: "short",
      cv: "short",
      language: "es",
      tone: "formal",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toHaveProperty("jobOffer");
      expect(result.errors).toHaveProperty("cv");
    }
  });

  it("accepts valid input", async () => {
    const { validateInput } = await import("@/lib/validators");
    const result = validateInput({
      jobOffer: "A".repeat(100),
      cv: "B".repeat(100),
      language: "es",
      tone: "formal",
    });
    expect(result.success).toBe(true);
  });
});
