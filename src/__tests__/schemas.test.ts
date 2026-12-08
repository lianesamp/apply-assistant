import { describe, it, expect } from "vitest";
import {
  analysisInputSchema,
  matchAnalysisSchema,
  interviewPrepSchema,
  historyEntrySchema,
} from "@/lib/schemas";

// ---------------------------------------------------------------------------
// analysisInputSchema
// ---------------------------------------------------------------------------

describe("analysisInputSchema", () => {
  const validInput = {
    jobOffer: "A".repeat(100),
    cv: "B".repeat(100),
    language: "es" as const,
    tone: "formal" as const,
  };

  it("accepts valid input", () => {
    const result = analysisInputSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("rejects job offer shorter than minimum", () => {
    const result = analysisInputSchema.safeParse({
      ...validInput,
      jobOffer: "too short",
    });
    expect(result.success).toBe(false);
  });

  it("rejects cv shorter than minimum", () => {
    const result = analysisInputSchema.safeParse({
      ...validInput,
      cv: "too short",
    });
    expect(result.success).toBe(false);
  });

  it("rejects job offer exceeding max length", () => {
    const result = analysisInputSchema.safeParse({
      ...validInput,
      jobOffer: "A".repeat(15_001),
    });
    expect(result.success).toBe(false);
  });

  it("rejects cv exceeding max length", () => {
    const result = analysisInputSchema.safeParse({
      ...validInput,
      cv: "B".repeat(15_001),
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid language", () => {
    const result = analysisInputSchema.safeParse({
      ...validInput,
      language: "fr",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid tone", () => {
    const result = analysisInputSchema.safeParse({
      ...validInput,
      tone: "casual",
    });
    expect(result.success).toBe(false);
  });

  it("accepts all supported languages", () => {
    for (const lang of ["es", "en", "pt"]) {
      const result = analysisInputSchema.safeParse({
        ...validInput,
        language: lang,
      });
      expect(result.success).toBe(true);
    }
  });

  it("accepts both tones", () => {
    for (const tone of ["formal", "friendly"]) {
      const result = analysisInputSchema.safeParse({
        ...validInput,
        tone,
      });
      expect(result.success).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// matchAnalysisSchema
// ---------------------------------------------------------------------------

describe("matchAnalysisSchema", () => {
  const validAnalysis = {
    score: 75,
    scoreJustification: "Strong match on frontend skills",
    matchedSkills: [
      { skill: "React", evidence: "3 years of React experience" },
    ],
    missingSkills: [
      { skill: "Kubernetes", tip: "Take a free K8s course on KodeKloud" },
    ],
    niceToHaveSkills: ["GraphQL"],
    atsKeywords: ["React", "TypeScript", "CI/CD"],
    jobDetails: {
      role: "Frontend Developer",
      company: "Acme Corp",
      location: "Madrid, Spain",
      workMode: "hybrid",
      salary: "35k-45k EUR",
      languageRequired: "Spanish",
    },
  };

  it("accepts a valid match analysis", () => {
    const result = matchAnalysisSchema.safeParse(validAnalysis);
    expect(result.success).toBe(true);
  });

  it("rejects score below 0", () => {
    const result = matchAnalysisSchema.safeParse({
      ...validAnalysis,
      score: -1,
    });
    expect(result.success).toBe(false);
  });

  it("rejects score above 100", () => {
    const result = matchAnalysisSchema.safeParse({
      ...validAnalysis,
      score: 101,
    });
    expect(result.success).toBe(false);
  });

  it("accepts null salary and languageRequired", () => {
    const result = matchAnalysisSchema.safeParse({
      ...validAnalysis,
      jobDetails: {
        ...validAnalysis.jobDetails,
        salary: null,
        languageRequired: null,
      },
    });
    expect(result.success).toBe(true);
  });

  it("accepts score 0 and score 100", () => {
    expect(
      matchAnalysisSchema.safeParse({ ...validAnalysis, score: 0 }).success
    ).toBe(true);
    expect(
      matchAnalysisSchema.safeParse({ ...validAnalysis, score: 100 }).success
    ).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// interviewPrepSchema
// ---------------------------------------------------------------------------

describe("interviewPrepSchema", () => {
  const makeQuestion = (i: number) => ({
    question: `Question ${i}`,
    category: i <= 4 ? ("technical" as const) : ("behavioral" as const),
    whatTheyWant: `They want to hear about ${i}`,
    cvHint: `Your CV mentions ${i}`,
  });

  it("accepts exactly 8 questions", () => {
    const result = interviewPrepSchema.safeParse({
      questions: Array.from({ length: 8 }, (_, i) => makeQuestion(i + 1)),
    });
    expect(result.success).toBe(true);
  });

  it("rejects fewer than 8 questions", () => {
    const result = interviewPrepSchema.safeParse({
      questions: Array.from({ length: 7 }, (_, i) => makeQuestion(i + 1)),
    });
    expect(result.success).toBe(false);
  });

  it("rejects more than 8 questions", () => {
    const result = interviewPrepSchema.safeParse({
      questions: Array.from({ length: 9 }, (_, i) => makeQuestion(i + 1)),
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid category", () => {
    const result = interviewPrepSchema.safeParse({
      questions: Array.from({ length: 8 }, (_, i) => ({
        ...makeQuestion(i + 1),
        category: "cultural",
      })),
    });
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// historyEntrySchema
// ---------------------------------------------------------------------------

describe("historyEntrySchema", () => {
  it("accepts a valid history entry", () => {
    const result = historyEntrySchema.safeParse({
      id: "abc-123",
      role: "Frontend Developer",
      company: "Acme Corp",
      score: 75,
      date: "2026-12-08",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing fields", () => {
    const result = historyEntrySchema.safeParse({
      id: "abc-123",
      role: "Frontend Developer",
    });
    expect(result.success).toBe(false);
  });
});
