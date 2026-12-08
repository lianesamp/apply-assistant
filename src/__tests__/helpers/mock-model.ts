import { MockLanguageModelV4 } from "ai/test";
import type { LanguageModelV4GenerateResult } from "@ai-sdk/provider";

/**
 * Creates a MockLanguageModelV4 that returns the given object as JSON text.
 * Saves repeating the verbose doGenerate shape in every test file.
 */
export function createMockModel(responseData: unknown) {
  return new MockLanguageModelV4({
    doGenerate: async (): Promise<LanguageModelV4GenerateResult> => ({
      content: [
        { type: "text", text: JSON.stringify(responseData) },
      ],
      finishReason: { unified: "stop", raw: undefined },
      usage: {
        inputTokens: { total: 100, noCache: 100, cacheRead: undefined, cacheWrite: undefined },
        outputTokens: { total: 50, text: 50, reasoning: undefined },
      },
      warnings: [],
    }),
  });
}
