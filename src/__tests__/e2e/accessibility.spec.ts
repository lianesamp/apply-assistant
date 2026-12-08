import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * AUTOMATED ACCESSIBILITY AUDIT — axe-core via Playwright
 *
 * HOW axe-core WORKS:
 * axe-core is an accessibility engine that checks the live DOM against WCAG rules.
 * It inspects the actual rendered page (not source code), so it catches issues that
 * static linters miss: missing alt text on dynamically loaded images, low contrast
 * from CSS, aria relationships broken by React rendering, etc.
 *
 * WHAT IT CHECKS (examples):
 * - Color contrast ratios (WCAG AA: 4.5:1 for text, 3:1 for large text)
 * - Missing form labels
 * - Invalid ARIA attributes or roles
 * - Heading hierarchy (h1 → h2 → h3, no skipping)
 * - Keyboard focus indicators
 * - Image alt text
 *
 * WHAT IT CANNOT CHECK:
 * - Whether alt text is *meaningful* (it only checks it exists)
 * - Screen reader flow / announcement order
 * - Keyboard navigation UX (tab order logic)
 * - Whether aria-live regions update at the right moments
 * Those require manual testing with a real screen reader (NVDA, VoiceOver).
 *
 * LARAVEL COMPARISON:
 * In Laravel/Blade, you'd run axe as a browser extension or in Cypress.
 * Here it runs inside Playwright as part of the CI pipeline — every push
 * is automatically checked for accessibility regressions.
 */

// Mock data for the analysis result (same as full-flow.spec.ts)
const mockAnalysis = {
  score: 82,
  scoreJustification: "Strong frontend match with React and TypeScript experience",
  matchedSkills: [
    { skill: "React", evidence: "3 years building SPAs with React" },
    { skill: "TypeScript", evidence: "Used across all projects" },
  ],
  missingSkills: [
    { skill: "Docker", tip: "Complete the Docker Getting Started tutorial" },
  ],
  niceToHaveSkills: ["GraphQL"],
  atsKeywords: ["React", "TypeScript", "REST API"],
  jobDetails: {
    role: "Frontend Developer",
    company: "TestCo",
    location: "Madrid",
    workMode: "hybrid",
    salary: "35k-45k EUR",
    languageRequired: "Spanish",
  },
};

const mockInterviewPrep = {
  questions: Array.from({ length: 8 }, (_, i) => ({
    question: `Interview question ${i + 1}`,
    category: i < 4 ? "technical" : "behavioral",
    whatTheyWant: `What they want for Q${i + 1}`,
    cvHint: `CV hint for Q${i + 1}`,
  })),
};

test.describe("Accessibility Audit", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/api/analyze", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(mockAnalysis),
      });
    });

    await page.route("**/api/cover-letter", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/plain; charset=utf-8",
        body: "Dear Hiring Manager,\n\nI am writing to express my interest in the Frontend Developer position.\n\nBest regards,\nJohn Doe",
      });
    });

    await page.route("**/api/interview", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(mockInterviewPrep),
      });
    });
  });

  test("initial page has no accessibility violations", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Apply Assistant" })).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();

    expect(results.violations).toEqual([]);
  });

  test("analysis results page has no accessibility violations", async ({ page }) => {
    await page.goto("/");

    // Fill in the form and submit
    await page.getByLabel("Job Offer").fill("A".repeat(100));
    await page.getByLabel(/Your CV/).fill("B".repeat(100));
    await page.getByRole("button", { name: "Analyse Match" }).click();

    // Wait for analysis results
    await expect(page.getByText("Match Score")).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();

    expect(results.violations).toEqual([]);
  });

  test("full flow page (with cover letter + interview) has no violations", async ({
    page,
  }) => {
    await page.goto("/");

    await page.getByLabel("Job Offer").fill("A".repeat(100));
    await page.getByLabel(/Your CV/).fill("B".repeat(100));
    await page.getByRole("button", { name: "Analyse Match" }).click();
    await expect(page.getByText("Match Score")).toBeVisible();

    // Generate cover letter
    await page.getByRole("button", { name: "Generate Cover Letter" }).click();
    await expect(page.getByText("Dear Hiring Manager")).toBeVisible();

    // Generate interview prep
    await page.getByRole("button", { name: "Interview Prep" }).click();
    await expect(page.getByText("Interview question 1")).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();

    expect(results.violations).toEqual([]);
  });
});
