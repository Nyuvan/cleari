import type { CSSProperties } from "react";
import Workspace from "@/components/Workspace";
import ThemeToggle from "@/components/ThemeToggle";

export default function Home() {
  return (
    <div id="top" className="min-h-screen">
      <a
        href="#workspace"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[var(--violet-strong)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--violet-ink)]"
      >
        Skip to the workspace
      </a>

      <header className="site-header">
        <div className="shell flex items-center justify-between gap-4 py-3.5">
          <a href="#top" className="brand">
            <span className="brand-mark" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v18M3 12h18" opacity="0" />
                <path d="M5 5h9l5 5v9H5z" />
                <path d="M14 5v5h5" />
              </svg>
            </span>
            CLEARI<span className="brand-dot">.</span>
          </a>

          <nav aria-label="Primary" className="hidden items-center gap-7 sm:flex">
            <a href="#workspace" className="nav-link">Workspace</a>
            <a href="#how-heading" className="nav-link">How it works</a>
            <a href="#how-heading" className="nav-link hidden md:inline">Evidence</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <span className="badge-sample">
              <span className="hidden sm:inline">Mock sample included</span>
              <span className="sm:hidden">Sample</span>
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main>
        <section className="shell hero" aria-labelledby="hero-heading">
          <div className="rise">
            <p className="eyebrow">Document intelligence · evidence-first</p>
            <h1 id="hero-heading" className="display hero-title">
              Understand any document, <span className="hero-accent">in plain language.</span>
            </h1>
            <p className="hero-lede">
              Upload a PDF or a photo of a letter, contract or bill. CLEARI pulls out the facts, dates and next
              steps that matter — each one tied back to the exact line it came from.
            </p>
            <div className="hero-actions">
              <a href="#workspace" className="btn btn-primary">
                Analyse a document
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </a>
              <a href="#how-heading" className="btn btn-outline">See how it works</a>
            </div>
            <ul className="hero-points" aria-label="What CLEARI gives you">
              <li className="hero-point">Every fact evidence-linked</li>
              <li className="hero-point" style={{ "--dot": "var(--coral)" } as CSSProperties}>English &amp; हिंदी</li>
              <li className="hero-point" style={{ "--dot": "var(--mint)" } as CSSProperties}>PDF or photo</li>
              <li className="hero-point" style={{ "--dot": "var(--sky)" } as CSSProperties}>No account needed</li>
            </ul>
            <p className="hero-privacy">
              Uploaded documents are analysed by AI on the server and every fact is tied to a quoted line from
              your document. Free-tier AI may retain submissions — avoid uploading highly sensitive documents.
            </p>
          </div>

          <div className="hero-art rise rise-1" aria-hidden="true">
            <div className="doc-card">
              <div className="doc-top">
                <span className="doc-title">Lease renewal · p.2</span>
                <span className="doc-badge">Verified</span>
              </div>
              <div className="doc-line" style={{ width: "82%" }} />
              <div className="doc-line short" />
              <div className="doc-quote">
                “…the monthly rent will be £1,450, payable on the first of each month…”
              </div>
              <div className="doc-line" style={{ width: "88%" }} />
              <div className="doc-line short" />
              <div className="doc-line" style={{ width: "54%" }} />
            </div>
            <span className="float-tag tag-deadline"><span className="dot" />Deadline <strong>18 Jan</strong></span>
            <span className="float-tag tag-amount"><span className="dot" />Amount <strong>£1,450</strong></span>
            <span className="float-tag tag-lang"><span className="dot" />हिंदी ready</span>
          </div>
        </section>

        <section id="workspace" aria-labelledby="workspace-section-heading" className="shell">
          <div className="section-head">
            <div>
              <p className="eyebrow">Workspace</p>
              <h2 id="workspace-section-heading" className="section-title">Your reading desk</h2>
            </div>
            <p className="section-note">
              Bring one document. Choose a language, then read the short version, check the evidence and work
              through the next steps.
            </p>
          </div>
          <div className="workspace-shell rise rise-1">
            <Workspace />
          </div>
        </section>

        <section aria-labelledby="how-heading" className="shell rise rise-2 mt-20">
          <div className="section-head">
            <div>
              <p className="eyebrow">How it works</p>
              <h2 id="how-heading" className="section-title">Three steps. Every claim traceable.</h2>
            </div>
            <p className="section-note">
              No black-box summaries. Each fact, date and amount shows the line it came from, so you can check
              it yourself in seconds.
            </p>
          </div>
          <div className="how-grid">
            <article className="how-card" style={{ "--step": "var(--violet)" } as CSSProperties}>
              <p className="how-index">01</p>
              <h3 className="how-title">Bring a document</h3>
              <p className="how-text">A PDF, or a clear photo of a printed page. Scans and phone photos count.</p>
            </article>
            <article className="how-card" style={{ "--step": "var(--coral)" } as CSSProperties}>
              <p className="how-index">02</p>
              <h3 className="how-title">Read the short version</h3>
              <p className="how-text">A plain-language summary, the facts that matter, and every date you need to act on.</p>
            </article>
            <article className="how-card" style={{ "--step": "var(--mint)" } as CSSProperties}>
              <p className="how-index">03</p>
              <h3 className="how-title">Check the evidence</h3>
              <p className="how-text">Every claim links to the exact line it came from, so you never have to take a summary on trust.</p>
            </article>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="shell flex flex-wrap items-center justify-between gap-3">
          <p className="brand text-lg">
            <span className="brand-mark" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 5h9l5 5v9H5z" />
                <path d="M14 5v5h5" />
              </svg>
            </span>
            CLEARI<span className="brand-dot">.</span>
          </p>
          <p className="footer-note">
            AI-powered analysis · the sample workspace is clearly labelled mock content · evidence quoted from your document
          </p>
        </div>
      </footer>
    </div>
  );
}
