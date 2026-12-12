export type EvidenceRef = {
  id: string;
  label: string;
  quote: string;
  location: string;
};

export type MockAnalysis = {
  documentTitle: string;
  summary: string;
  facts: { label: string; value: string; evidenceId: string }[];
  deadlines: { label: string; date: string; evidenceId: string }[];
  evidence: EvidenceRef[];
  nextSteps: { id: string; text: string; evidenceId: string }[];
  /** Lines shown in the document preview; `evidenceId` links a line to its citation. */
  previewLines: { id: string; text: string; evidenceId?: string }[];
};

/**
 * Mock analysis for the M1 design preview.
 * Every value below is sample content, NOT AI output. Replace this module
 * with a real analysis service in Milestone 2.
 */
export const mockAnalysis: MockAnalysis = {
  documentTitle: "Lease renewal letter — 14 Mill Road",
  summary:
    "Your landlord is offering a new 12-month lease from 1 February 2026 at £1,450 per month. Rent stays the same until April, then rises by £50. You have until 18 January 2026 to accept in writing, or the current lease ends on 31 January.",
  facts: [
    { label: "New monthly rent", value: "£1,450 from 1 Feb 2026", evidenceId: "ev-rent" },
    { label: "Rent increase", value: "+£50/month from 1 April 2026", evidenceId: "ev-increase" },
    { label: "Lease term", value: "12 months", evidenceId: "ev-term" },
    { label: "Deposit", value: "£1,450 (unchanged, already held)", evidenceId: "ev-deposit" },
  ],
  deadlines: [
    { label: "Accept the renewal in writing", date: "18 January 2026", evidenceId: "ev-accept" },
    { label: "Current lease ends", date: "31 January 2026", evidenceId: "ev-end" },
    { label: "Rent rises to £1,500", date: "1 April 2026", evidenceId: "ev-increase" },
  ],
  evidence: [
    {
      id: "ev-rent",
      label: "Rent",
      quote: "…the monthly rent will be £1,450, payable on the first of each month…",
      location: "Paragraph 2",
    },
    {
      id: "ev-increase",
      label: "Rent increase",
      quote: "…from 1 April 2026 the rent will increase by £50 to £1,500 per month…",
      location: "Paragraph 2",
    },
    {
      id: "ev-term",
      label: "Lease term",
      quote: "…this renewal runs for a fixed term of twelve months from 1 February 2026…",
      location: "Paragraph 1",
    },
    {
      id: "ev-deposit",
      label: "Deposit",
      quote: "…your existing deposit of £1,450 will continue to be held under this renewal…",
      location: "Paragraph 4",
    },
    {
      id: "ev-accept",
      label: "How to accept",
      quote: "…please confirm acceptance in writing by 18 January 2026…",
      location: "Paragraph 5",
    },
    {
      id: "ev-end",
      label: "Current lease end",
      quote: "…your current lease ends on 31 January 2026…",
      location: "Paragraph 1",
    },
  ],
  nextSteps: [
    { id: "s1", text: "Reply in writing before 18 January 2026 to accept, or ask for changes", evidenceId: "ev-accept" },
    { id: "s2", text: "Budget for £1,500/month from 1 April 2026", evidenceId: "ev-increase" },
    { id: "s3", text: "Check the deposit protection certificate still matches £1,450", evidenceId: "ev-deposit" },
    { id: "s4", text: "Keep a copy of your acceptance email or letter", evidenceId: "ev-accept" },
  ],
  previewLines: [
    { id: "l1", text: "Dear Ms Patel,", evidenceId: undefined },
    { id: "l2", text: "Thank you for tenancy at 14 Mill Road. Your current lease ends on 31 January 2026.", evidenceId: "ev-end" },
    { id: "l3", text: "We would like to offer a renewal for a fixed term of twelve months from 1 February 2026.", evidenceId: "ev-term" },
    { id: "l4", text: "Under the renewal, the monthly rent will be £1,450, payable on the first of each month.", evidenceId: "ev-rent" },
    { id: "l5", text: "From 1 April 2026 the rent will increase by £50 to £1,500 per month.", evidenceId: "ev-increase" },
    { id: "l6", text: "Your existing deposit of £1,450 will continue to be held under this renewal.", evidenceId: "ev-deposit" },
    { id: "l7", text: "To accept, please confirm acceptance in writing by 18 January 2026.", evidenceId: "ev-accept" },
    { id: "l8", text: "If we do not hear from you, the lease will end on 31 January 2026.", evidenceId: "ev-end" },
    { id: "l9", text: "Yours sincerely, Hartley Lettings Ltd", evidenceId: undefined },
  ],
};

export type ChatReply = { answer: string; evidenceId?: string };

/** Canned, keyword-matched mock replies. This is not AI and does not read the uploaded file. */
export function mockChatReply(question: string): ChatReply {
  const q = question.toLowerCase();
  if (/(when|deadline|date|by|accept)/.test(q) && /(accept|sign|reply|renew)/.test(q)) {
    return {
      answer:
        "Mock answer: you need to accept in writing by 18 January 2026. That date is in paragraph 5 of the sample letter.",
      evidenceId: "ev-accept",
    };
  }
  if (/(rent|cost|pay|price|£|increase|rise)/.test(q)) {
    return {
      answer:
        "Mock answer: rent is £1,450/month from 1 February 2026, rising to £1,500/month (£50 more) from 1 April 2026.",
      evidenceId: "ev-increase",
    };
  }
  if (/(deposit)/.test(q)) {
    return {
      answer: "Mock answer: the existing £1,450 deposit stays held under the renewal — no new deposit is due.",
      evidenceId: "ev-deposit",
    };
  }
  if (/(how long|term|duration|months)/.test(q)) {
    return {
      answer: "Mock answer: the renewal runs for twelve months from 1 February 2026.",
      evidenceId: "ev-term",
    };
  }
  if (/(end|current lease|expire)/.test(q)) {
    return {
      answer: "Mock answer: your current lease ends on 31 January 2026 if you do not renew.",
      evidenceId: "ev-end",
    };
  }
  return {
    answer:
      "Mock reply: CLEARI is not connected to an AI provider in this milestone, so this chat uses canned answers about the sample letter only. Try asking about the rent, deposit, or the acceptance deadline.",
  };
}
