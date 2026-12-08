import { test, expect } from "@playwright/test";

/**
 * E2E TEST — Full flow with mocked AI model
 *
 * HOW WE MOCK IN PLAYWRIGHT:
 * Playwright's `page.route()` intercepts HTTP requests at the network level.
 * When the browser fetches `/api/analyze`, Playwright catches it and returns
 * our fake response — the real API route never runs, and Gemini is never called.
 *
 * This is different from Vitest mocks (which replace JS modules in memory).
 * Here we're testing the FULL browser experience: React rendering, form
 * submission, network requests, DOM updates, accessibility.
 *
 * WHY MOCK?
 * - E2E tests must be deterministic (same result every run)
 * - LLM responses vary between calls
 * - We don't want to burn API quota in CI
 * - Tests should work offline
 */

// Realistic mock data matching our Zod schemas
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

const sampleJobOffer = `
We are looking for a Frontend Developer with 3+ years of experience in React
and TypeScript. You will work on our SaaS product, building new features and
improving performance. Requirements: React, TypeScript, REST APIs, Git.
Nice to have: GraphQL, Docker. Location: Madrid, hybrid. Salary: 35k-45k EUR.
`.trim();

const sampleCV = `
# John Doe — Frontend Developer

## Experience
- 3 years building SPAs with React and TypeScript
- Built REST API integrations for multiple projects
- Used Git and GitHub for version control

## Skills
React, TypeScript, JavaScript, HTML, CSS, Tailwind, Git

## Education
Computer Science degree, University of Madrid
`.trim();

test.describe("Apply Assistant — Full Flow", () => {
  test.beforeEach(async ({ page }) => {
    // Mock /api/analyze — returns structured JSON
    await page.route("**/api/analyze", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(mockAnalysis),
      });
    });

    // Mock /api/cover-letter — returns streamed plain text
    await page.route("**/api/cover-letter", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/plain; charset=utf-8",
        body: "Dear Hiring Manager,\n\nI am writing to express my interest in the Frontend Developer position at TestCo. With 3 years of React and TypeScript experience, I am confident I can contribute to your team.\n\nBest regards,\nJohn Doe",
      });
    });

    // Mock /api/interview — returns structured JSON
    await page.route("**/api/interview", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(mockInterviewPrep),
      });
    });
  });

  test("complete flow: input → analysis → cover letter → interview prep", async ({
    page,
  }) => {
    await page.goto("/");

    // 1. Verify the page loaded
    await expect(page.getByRole("heading", { name: "Apply Assistant" })).toBeVisible();

    // 2. Fill in the form
    await page.getByLabel("Job Offer").fill(sampleJobOffer);
    await page.getByLabel(/Your CV/).fill(sampleCV);
    // Language and tone default to Spanish/Formal — leave them

    // 3. Submit the analysis
    await page.getByRole("button", { name: "Analyse Match" }).click();

    // 4. Verify analysis results appear
    await expect(page.getByText("Match Score")).toBeVisible();
    await expect(page.getByText("82%").first()).toBeVisible();
    // Use role-based selectors to avoid matching text inside textareas/history
    await expect(page.getByRole("definition").filter({ hasText: "Frontend Developer" })).toBeVisible();
    await expect(page.getByRole("definition").filter({ hasText: "TestCo" })).toBeVisible();
    await expect(page.getByText("React").first()).toBeVisible();

    // 5. Verify skills sections
    await expect(page.getByText("Skills You Have")).toBeVisible();
    await expect(page.getByText("Skills to Improve")).toBeVisible();
    await expect(page.getByText("ATS Keywords to Add")).toBeVisible();

    // 6. Generate cover letter
    await page.getByRole("button", { name: "Generate Cover Letter" }).click();
    await expect(page.getByText("Dear Hiring Manager")).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy letter" })).toBeVisible();

    // 7. Generate interview prep
    await page.getByRole("button", { name: "Interview Prep" }).click();
    await expect(page.getByText("Interview question 1")).toBeVisible();
    await expect(page.getByText("Interview question 8")).toBeVisible();

    // Verify categories are shown
    const technicalBadges = page.getByText("technical", { exact: true });
    const behavioralBadges = page.getByText("behavioral", { exact: true });
    await expect(technicalBadges.first()).toBeVisible();
    await expect(behavioralBadges.first()).toBeVisible();
  });

  test("shows validation errors for empty inputs", async ({ page }) => {
    await page.goto("/");

    // Try to submit with empty fields
    await page.getByRole("button", { name: "Analyse Match" }).click();

    // Should show validation errors (client-side, before API call)
    await expect(page.getByText(/at least 50 characters/i).first()).toBeVisible();
  });

  test("privacy note is visible", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/not stored on our server/i)).toBeVisible();
  });
});
