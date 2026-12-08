import { describe, it, expect } from "vitest";
import { validateInput, formatScore, charCount } from "@/lib/validators";

// ---------------------------------------------------------------------------
// validateInput
// ---------------------------------------------------------------------------

describe("validateInput", () => {
  const validBody = {
    jobOffer: "A".repeat(100),
    cv: "B".repeat(100),
    language: "es",
    tone: "formal",
  };

  it("returns success: true for valid input", () => {
    const result = validateInput(validBody);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.language).toBe("es");
    }
  });

  it("returns field-level errors for invalid input", () => {
    const result = validateInput({
      jobOffer: "short",
      cv: "",
      language: "invalid",
      tone: "casual",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toHaveProperty("jobOffer");
      expect(result.errors).toHaveProperty("cv");
      expect(result.errors).toHaveProperty("language");
      expect(result.errors).toHaveProperty("tone");
    }
  });

  it("returns errors for completely wrong input types", () => {
    const result = validateInput("not an object");
    expect(result.success).toBe(false);
  });

  it("returns errors for null input", () => {
    const result = validateInput(null);
    expect(result.success).toBe(false);
  });

  it("keeps only the first error per field", () => {
    // An empty string violates both min length and "too short" — we keep one.
    const result = validateInput({
      jobOffer: "",
      cv: "",
      language: "es",
      tone: "formal",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      // Each field should have exactly one message
      expect(typeof result.errors["jobOffer"]).toBe("string");
      expect(typeof result.errors["cv"]).toBe("string");
    }
  });
});

// ---------------------------------------------------------------------------
// formatScore
// ---------------------------------------------------------------------------

describe("formatScore", () => {
  it("formats a normal score", () => {
    expect(formatScore(85)).toBe("85%");
  });

  it("formats zero", () => {
    expect(formatScore(0)).toBe("0%");
  });

  it("formats 100", () => {
    expect(formatScore(100)).toBe("100%");
  });

  it("clamps scores above 100", () => {
    expect(formatScore(150)).toBe("100%");
  });

  it("clamps scores below 0", () => {
    expect(formatScore(-10)).toBe("0%");
  });

  it("rounds decimal scores", () => {
    expect(formatScore(85.7)).toBe("86%");
  });
});

// ---------------------------------------------------------------------------
// charCount
// ---------------------------------------------------------------------------

describe("charCount", () => {
  it("counts characters correctly", () => {
    const result = charCount("hello", 100);
    expect(result.count).toBe(5);
    expect(result.exceeded).toBe(false);
  });

  it("detects exceeded limit", () => {
    const result = charCount("hello", 3);
    expect(result.exceeded).toBe(true);
  });

  it("formats display string with count and max", () => {
    const result = charCount("A".repeat(1234), 15000);
    // toLocaleString separator depends on locale, so check structure
    expect(result.display).toMatch(/^1[.,]?234 \/ 15[.,]?000$/);
  });

  it("handles empty string", () => {
    const result = charCount("", 100);
    expect(result.count).toBe(0);
    expect(result.exceeded).toBe(false);
  });

  it("handles exact limit", () => {
    const result = charCount("abc", 3);
    expect(result.exceeded).toBe(false);
  });
});
