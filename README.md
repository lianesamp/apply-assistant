# Apply Assistant

AI-powered job application helper. Paste a job offer and your CV to get:

1. **Match Analysis** — structured score, matched/missing skills, ATS keywords, job details
2. **Cover Letter** — streamed in real time, tailored to the job and your experience
3. **Interview Prep** — 8 questions (technical + behavioral) with tips from your CV

Built as a portfolio project to learn AI integration in web apps: structured output, streaming, prompt design, and testing AI code.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| AI | Vercel AI SDK v7 + Google Gemini (free tier) |
| Validation | Zod v4 |
| Styling | Tailwind CSS v4 |
| Rate Limiting | Upstash Redis (sliding window) |
| Unit Tests | Vitest |
| E2E Tests | Playwright + axe-core |
| CI | GitHub Actions |
| Deploy | Vercel |

## Getting Started

### Prerequisites

- Node.js 18+
- A [Google AI Studio](https://aistudio.google.com/) API key (free tier)
- (Optional) [Upstash Redis](https://upstash.com/) for rate limiting

### Setup

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local
```

Edit `.env.local` and add your API key:

```env
GOOGLE_GENERATIVE_AI_API_KEY=your_key_here

# Optional: override the default model
# AI_MODEL_ID=gemini-3.8-flash

# Optional: Upstash Redis for rate limiting (auto-injected on Vercel)
# KV_REST_API_URL=https://...
# KV_REST_API_TOKEN=...
```

### Development

```bash
npm run dev          # Start dev server on http://localhost:3000
```

### Testing

```bash
npm test             # Run unit tests (Vitest)
npm run test:e2e     # Run E2E + accessibility tests (Playwright)
npm run test:e2e:ui  # Playwright UI mode (interactive)
npm run lint         # ESLint
npm run type-check   # TypeScript type checking
```

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── analyze/route.ts      # POST — structured match analysis
│   │   ├── cover-letter/route.ts  # POST — streamed cover letter
│   │   └── interview/route.ts     # POST — 8 interview questions
│   ├── layout.tsx                 # Root layout (Server Component)
│   ├── page.tsx                   # Home page (Server Component)
│   └── globals.css                # Tailwind + a11y styles
├── components/
│   ├── app-shell.tsx              # Client shell orchestrating the flow
│   ├── input-form.tsx             # Form with client-side validation
│   ├── match-analysis.tsx         # Structured analysis display
│   ├── cover-letter.tsx           # Streaming UI with stop button
│   ├── interview-prep.tsx         # Interview questions cards
│   ├── history-panel.tsx          # localStorage history sidebar
│   ├── privacy-note.tsx           # Privacy notice
│   └── ui/                        # Reusable UI primitives
├── lib/
│   ├── schemas.ts                 # Zod schemas (shared by routes + UI)
│   ├── validators.ts              # Shared input validation
│   ├── constants.ts               # Model ID, limits, languages, tones
│   ├── model.ts                   # Centralized model factory
│   ├── rate-limit.ts              # Upstash Redis rate limiting
│   ├── history.ts                 # localStorage CRUD
│   └── prompts/                   # System prompts per feature
└── __tests__/
    ├── api/                       # Route tests with MockLanguageModelV4
    ├── e2e/                       # Playwright: full flow + accessibility
    ├── helpers/                   # Shared mock model factory
    ├── schemas.test.ts            # Schema validation tests
    └── validators.test.ts         # Validator unit tests
```

## Key Features

- **Structured output** — Zod schemas + `Output.object()` ensure the AI returns valid, typed JSON
- **Streaming** — Cover letter streams token by token with a stop button (AbortController)
- **On-demand generation** — Cover letter and interview prep only call the API when you click (saves quota)
- **Rate limiting** — Upstash Redis sliding window (5 requests / 10 min), graceful degradation when unavailable
- **Prompt injection defense** — User data wrapped in XML delimiters, treated as DATA not instructions
- **Prompt chaining** — Analysis result feeds into cover letter and interview prompts
- **CV persistence** — CV saved in localStorage, never sent to our server
- **Accessibility** — WCAG AA compliant (axe-core verified), semantic HTML, aria-live for streaming, keyboard navigation, reduced-motion support
- **Dark mode** — Automatic via `prefers-color-scheme`

## Deploy to Vercel

1. Push the repo to GitHub
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository
3. Add environment variables in the Vercel dashboard:
   - `GOOGLE_GENERATIVE_AI_API_KEY` — your Google AI Studio key
4. (Optional) Add Upstash Redis via Vercel Marketplace:
   - Go to your project → Storage → Browse Marketplace → Upstash Redis
   - This auto-injects `KV_REST_API_URL` and `KV_REST_API_TOKEN`
5. Deploy — Vercel auto-detects Next.js and builds it

## Learning

See [LEARNING.md](LEARNING.md) for a glossary of concepts introduced at each step — tokens, streaming, structured output, prompt design, rate limiting, accessibility, and more. Each concept includes a comparison to Laravel for developers coming from that background.

## License

MIT
