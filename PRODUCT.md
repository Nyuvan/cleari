# Product context (Impeccable init — inferred from the M1 brief, owner to confirm)

CLEARI helps people who receive dense, consequential documents — lease
letters, contracts, bills, official notices — understand them in plain
language: a short summary, the key facts and deadlines, evidence for every
claim, next steps, and questions answered from the document itself.

- **Audience:** non-specialist readers facing documents they must act on.
- **Use:** upload a PDF or photo of a document; leave knowing what it says,
  what matters, and what to do next.
- **Tone:** calm, precise, editorial — a reading desk, not a dashboard.
  Warm paper, ink type, one deep-green accent, highlighter-yellow evidence.
- **Truthfulness rule (current):** AI analysis uses a server-side Gemini
  adapter (`lib/ai/`); uploaded files are sent to the CLEARI server for
  processing and CLEARI does not persist uploaded documents. The sample
  workspace uses mock content and is clearly labelled as such.
  _(Historical M1 rule: mock/sample content labelled everywhere; no AI
  provider connected and no file left the browser.)_

Assumptions (inferred, not supplied): document types above, English-language
UI, and the sample lease letter as the demo document.
