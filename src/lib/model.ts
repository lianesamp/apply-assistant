import { google } from "@ai-sdk/google";
import { MODEL_ID } from "./constants";

/**
 * Returns the configured Google Gemini model instance.
 *
 * Centralised here so:
 * 1. Every route uses the same model (single constant, your point #7)
 * 2. Tests can import this and know what to mock
 * 3. Swapping providers later means changing one file
 *
 * The AI SDK's `google()` function creates a "model instance" — an object
 * that knows how to talk to the Gemini API. It doesn't make any network
 * requests yet; those happen when you pass it to `generateText`/`streamText`.
 */
export function getModel() {
  return google(MODEL_ID);
}
