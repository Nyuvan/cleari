import Workspace from "@/components/Workspace";

export default function Home() {
  return (
    <div className="min-h-screen">
      <a href="#workspace" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[var(--color-ink)] focus:px-4 focus:py-2 focus:text-white">
        Skip to the workspace
      </a>

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <p className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
          CLEARI<span className="text-[var(--color-accent)]">.</span>
        </p>
        <p className="rounded-full border border-[var(--color-mock-line)] bg-[var(--color-mock-bg)] px-3 py-1.5 text-xs font-semibold sm:text-sm">
          <span className="hidden sm:inline">Milestone 1 preview · mock data, no AI yet</span>
          <span className="sm:hidden">Mock preview</span>
        </p>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 pb-20 sm:px-8">
        <section className="rise pb-10 pt-4 sm:pt-8">
          <h1 className="max-w-3xl font-[family-name:var(--font-display)] text-4xl font-semibold leading-[1.05] tracking-[-0.02em] sm:text-6xl">
            Understand any document, in plain language.
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--color-ink-soft)]">
            Upload a PDF or a photo of a letter, contract or bill, and see the key facts, deadlines and next
            steps — each one tied back to the words in your document.
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--color-ink-soft)]">
            This first build is a design preview with sample content. The upload flow is real; the analysis is
            mocked until an AI provider is connected in a later milestone.
          </p>
        </section>

        <div id="workspace" className="rise rise-1 scroll-mt-6">
          <Workspace />
        </div>

        <section aria-labelledby="how-heading" className="rise rise-2 mt-16 grid gap-8 border-t border-[var(--color-line)] pt-10 sm:grid-cols-3">
          <h2 id="how-heading" className="sr-only">How CLEARI will work</h2>
          <div>
            <h3 className="text-lg font-semibold">1. Bring a document</h3>
            <p className="mt-2 leading-relaxed text-[var(--color-ink-soft)]">
              A PDF, or a clear photo of a printed page. Scans and phone photos count.
            </p>
          </div>
          <div>
            <h3 className="text-lg font-semibold">2. Read the short version</h3>
            <p className="mt-2 leading-relaxed text-[var(--color-ink-soft)]">
              A plain-language summary, the facts that matter, and every date you need to act on.
            </p>
          </div>
          <div>
            <h3 className="text-lg font-semibold">3. Check the evidence</h3>
            <p className="mt-2 leading-relaxed text-[var(--color-ink-soft)]">
              Every claim links to the exact line it came from, so you never have to take a summary on trust.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--color-line)]">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-6 text-sm text-[var(--color-ink-soft)] sm:px-8">
          <p className="font-[family-name:var(--font-display)] text-base font-semibold text-[var(--color-ink)]">CLEARI.</p>
          <p>Milestone 1 foundation · Mock analysis only — no AI provider connected.</p>
        </div>
      </footer>
    </div>
  );
}
