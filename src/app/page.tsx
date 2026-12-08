import { AppShell } from "@/components/app-shell";

/**
 * Home page — Server Component.
 *
 * The <h1> and static text are rendered on the server (no JS needed).
 * The <AppShell> is a Client Component that handles all interactive state.
 *
 * This pattern (Server Component page + Client Component shell) is the
 * recommended approach in Next.js App Router. It minimizes the JS bundle
 * while still allowing interactivity where needed.
 */
export default function Home() {
  return (
    <main className="flex-1 container mx-auto max-w-5xl px-4 py-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold">Apply Assistant</h1>
        <p className="mt-2 text-foreground/70">
          Paste a job offer and your CV. Get a match analysis, a tailored cover
          letter, and interview prep — powered by AI.
        </p>
      </header>

      <AppShell />
    </main>
  );
}
