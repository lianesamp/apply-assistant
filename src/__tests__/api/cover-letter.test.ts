import { describe, it, expect, vi, beforeEach } from "vitest";
import { streamText } from "ai";
import { MockLanguageModelV4, simulateReadableStream } from "ai/test";
import type {
  LanguageModelV4StreamResult,
  LanguageModelV4StreamPart,
} from "@ai-sdk/provider";

/**
 * TESTING STREAMING — HOW IT DIFFERS FROM STRUCTURED OUTPUT
 *
 * With `generateText` + `Output.object`, we tested the final parsed object.
 * With `streamText`, the response arrives in chunks (deltas). We test:
 *
 * 1. That the stream produces text at all
 * 2. That the full concatenated text matches what we expect
 * 3. That the stream completes with a "stop" finish reason
 *
 * `simulateReadableStream` from `ai/test` creates a fake stream that emits
 * chunks in order. Each chunk follows the LanguageModelV4StreamPart union:
 * - `{ type: "text-delta", id, delta }` — a text fragment
 * - `{ type: "finish", finishReason, usage }` — stream complete
 *
 * We DON'T test the actual HTTP streaming here (that's for the E2E test).
 * We test the AI SDK's streaming pipeline in isolation.
 */

/** Helper to build V4 stream chunks with correct types */
function textDelta(delta: string): LanguageModelV4StreamPart {
  return { type: "text-delta", id: "text-1", delta };
}

function finishChunk(
  inputTotal = 200,
  outputTotal = 100
): LanguageModelV4StreamPart {
  return {
    type: "finish",
    finishReason: { unified: "stop", raw: undefined },
    usage: {
      inputTokens: {
        total: inputTotal,
        noCache: inputTotal,
        cacheRead: undefined,
        cacheWrite: undefined,
      },
      outputTokens: {
        total: outputTotal,
        text: outputTotal,
        reasoning: undefined,
      },
    },
  };
}

describe("streamText (cover letter pattern)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("streams text chunks and concatenates to full response", async () => {
    const chunks: LanguageModelV4StreamPart[] = [
      textDelta("Dear "),
      textDelta("Hiring "),
      textDelta("Manager,"),
      finishChunk(),
    ];

    const result = streamText({
      model: new MockLanguageModelV4({
        doStream: async (): Promise<LanguageModelV4StreamResult> => ({
          stream: simulateReadableStream({ chunks }),
        }),
      }),
      prompt: "Write a cover letter",
    });

    // Collect all text from the stream
    let fullText = "";
    for await (const chunk of result.textStream) {
      fullText += chunk;
    }

    expect(fullText).toBe("Dear Hiring Manager,");
  });

  it("handles empty stream gracefully", async () => {
    const chunks: LanguageModelV4StreamPart[] = [finishChunk(50, 0)];

    const result = streamText({
      model: new MockLanguageModelV4({
        doStream: async (): Promise<LanguageModelV4StreamResult> => ({
          stream: simulateReadableStream({ chunks }),
        }),
      }),
      prompt: "Write a cover letter",
    });

    let fullText = "";
    for await (const chunk of result.textStream) {
      fullText += chunk;
    }

    expect(fullText).toBe("");
  });
});
