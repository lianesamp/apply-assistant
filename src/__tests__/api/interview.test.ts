import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateText, Output } from "ai";
import { interviewPrepSchema, type InterviewPrep } from "@/lib/schemas";
import { createMockModel } from "../helpers/mock-model";

const mockInterviewPrep: InterviewPrep = {
  questions: [
    {
      question: "Explain how React's reconciliation algorithm works.",
      category: "technical",
      whatTheyWant: "Understanding of virtual DOM diffing and fiber architecture",
      cvHint: "You have 3 years of React experience building SPAs",
    },
    {
      question: "How do you handle state management in large React applications?",
      category: "technical",
      whatTheyWant: "Knowledge of Redux, Context, or other state solutions and trade-offs",
      cvHint: "Your CV mentions TypeScript across frontend projects",
    },
    {
      question: "Describe your experience with CI/CD pipelines.",
      category: "technical",
      whatTheyWant: "Practical knowledge of automated testing and deployment",
      cvHint: "not found in CV",
    },
    {
      question: "How would you optimize a slow React component?",
      category: "technical",
      whatTheyWant: "Knowledge of React.memo, useMemo, profiling, and lazy loading",
      cvHint: "You mention performance optimization in your portfolio projects",
    },
    {
      question: "Tell me about a time you had to learn a new technology quickly.",
      category: "behavioral",
      whatTheyWant: "Adaptability and self-learning ability (STAR format)",
      cvHint: "You transitioned from Laravel to React recently",
    },
    {
      question: "Describe a situation where you disagreed with a team member.",
      category: "behavioral",
      whatTheyWant: "Conflict resolution and communication skills",
      cvHint: "not found in CV",
    },
    {
      question: "Tell me about a project you're most proud of.",
      category: "behavioral",
      whatTheyWant: "Passion, ownership, and ability to deliver results",
      cvHint: "Your portfolio includes several full-stack projects",
    },
    {
      question: "How do you handle tight deadlines and competing priorities?",
      category: "behavioral",
      whatTheyWant: "Time management and prioritization skills",
      cvHint: "not found in CV",
    },
  ],
};

describe("generateText with Output.object (interview prep pattern)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns structured output matching interviewPrepSchema", async () => {
    const { output } = await generateText({
      model: createMockModel(mockInterviewPrep),
      prompt: "Test prompt",
      output: Output.object({ schema: interviewPrepSchema }),
    });

    expect(output).toBeDefined();
    expect(output!.questions).toHaveLength(8);

    // Check categories
    const technical = output!.questions.filter((q) => q.category === "technical");
    const behavioral = output!.questions.filter((q) => q.category === "behavioral");
    expect(technical).toHaveLength(4);
    expect(behavioral).toHaveLength(4);

    // Check each question has all required fields
    for (const q of output!.questions) {
      expect(q.question).toBeTruthy();
      expect(q.whatTheyWant).toBeTruthy();
      expect(q.cvHint).toBeTruthy();
      expect(["technical", "behavioral"]).toContain(q.category);
    }
  });

  it("validates schema rejects fewer than 8 questions", () => {
    const invalid = {
      questions: mockInterviewPrep.questions.slice(0, 5),
    };
    const result = interviewPrepSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it("validates schema rejects invalid category", () => {
    const invalid = {
      questions: mockInterviewPrep.questions.map((q) => ({
        ...q,
        category: "cultural",
      })),
    };
    const result = interviewPrepSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });
});
