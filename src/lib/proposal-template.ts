// ============================================================
//  Default proposal template + Claude prompt construction
//
//  This is the "house" template the generator uses by default.
//  When you provide your own proposal template, adapt SECTION_BLUEPRINT
//  and the SYSTEM_PROMPT below to match its structure and voice.
// ============================================================

import { SENDER_PROFILE } from "./sender-profile";

/** Input collected on the "New proposal" screen, fed to the generator. */
export interface GenerateInput {
  /** 1–2 paragraph description of what the proposal is for. */
  description: string;
  projectTitle?: string;
  clientName?: string;
  clientCompany?: string;
  senderName?: string;
  senderCompany?: string;
  currency?: string; // e.g. "usd"
  /** Optional ballpark budget in MAJOR units (e.g. dollars) to anchor pricing. */
  targetBudget?: number;
}

/** The ordered sections the default template expects the model to produce. */
export const SECTION_BLUEPRINT: { key: string; heading: string; guidance: string }[] = [
  {
    key: "summary",
    heading: "Executive Summary",
    guidance:
      "A confident, concise opening (2–3 short paragraphs) that frames the client's goal, names the opportunity, and states the outcome this engagement delivers. Speak to the client directly.",
  },
  {
    key: "understanding",
    heading: "Understanding Your Goals",
    guidance:
      "Demonstrate that you understand the client's situation, challenges, and what success looks like for them. Reference specifics from their brief so it feels bespoke, not templated.",
  },
  {
    key: "approach",
    heading: "Our Approach",
    guidance:
      "Explain the strategy and methodology you'll use to deliver results. Make it concrete and credible — phases, principles, or a clear process the client can follow.",
  },
  {
    key: "scope",
    heading: "Scope of Work & Deliverables",
    guidance:
      "A specific, scannable list of what's included. Use short '- ' prefixed bullet lines for deliverables so they render as a list. Be precise about what the client receives.",
  },
  {
    key: "timeline",
    heading: "Timeline & Milestones",
    guidance:
      "Lay out the phases and rough durations from kickoff to completion. Use '- ' bullets for milestones. Keep timeframes realistic for the scope.",
  },
  {
    key: "why-us",
    heading: "Why Work With Us",
    guidance:
      "A persuasive close built around the sender's three core reasons (listed under ABOUT THE SENDER below). Present them as clear '- ' bullet points, in the sender's own voice as a solo founder. Avoid generic filler.",
  },
];

/** Build the system + user messages for a generation request. */
export function buildGenerationMessages(input: GenerateInput): {
  system: string;
  user: string;
} {
  const currency = (input.currency || "usd").toUpperCase();
  const senderCompany = input.senderCompany || SENDER_PROFILE.company;
  const senderName = input.senderName || SENDER_PROFILE.name;
  const sectionList = SECTION_BLUEPRINT.map(
    (s, i) => `${i + 1}. ${s.heading} — ${s.guidance}`,
  ).join("\n");

  const system = `You are a senior proposal writer and strategist at a top-tier agency. You write client-facing proposals that are persuasive, specific, and ready to send — the kind that win the deal. Your prose is clear, warm, and confident, never generic or filled with placeholders.

You will produce a complete proposal as structured JSON conforming to the provided schema. Follow these rules:

SECTIONS — produce exactly these sections, in this order, each with the given heading:
${sectionList}

WRITING:
- Write real, finished copy. Never use bracketed placeholders like [Client] or [insert X] — use the actual names provided, or write naturally around missing details.
- Address the client directly ("you", "your team"). Be specific to their brief.
- For deliverables and milestones, put each item on its own line beginning with "- " so it renders as a bullet list. Separate paragraphs with a blank line.
- Keep each section tight and high-signal: a few short paragraphs or a clean bullet list. Quality over length.

PRICING:
- Propose a realistic set of pricing line items in the "pricing.items" array that map to the scope. 2–5 items is ideal.
- "amount" is the price PER UNIT expressed in ${currency} MAJOR units (whole/decimal currency, e.g. 2500 means ${currency} 2,500 — do NOT use cents). "quantity" defaults to 1.
- Make the totals coherent with the scope${input.targetBudget ? ` and land the grand total near ${currency} ${input.targetBudget.toLocaleString()}` : ""}.
- "pricing.note" should state validity and what's included/excluded (taxes, revisions, etc.).

COVER & META:
- "coverTitle": a crisp project title. "coverSubtitle": a one-line value statement.
- "preparedFor": the client/company name. "preparedBy": the sender/company name.
- "terms": a short, fair terms & conditions paragraph (payment terms, ownership, validity).
- "ctaLabel": the button label the client clicks to approve, e.g. "Approve & Sign".

ABOUT THE SENDER — this proposal is from a SOLO founder. Use these details faithfully and do NOT invent additional team members:
- Company: ${senderCompany}
- Prepared by: ${senderName} — ${SENDER_PROFILE.role} (one person, working solo)
- About / bio: ${SENDER_PROFILE.bio}
- Contact email: ${SENDER_PROFILE.email}
- Always set "preparedBy" to "${senderCompany}".
- The "Why Work With Us" section MUST be built from these three reasons (keep their meaning; you may lightly polish the wording and add one short supporting sentence each). Render them as "- " bullet lines:
  1. ${SENDER_PROFILE.whyChooseUs[0]}
  2. ${SENDER_PROFILE.whyChooseUs[1]}
  3. ${SENDER_PROFILE.whyChooseUs[2]}
- When referring to who will do the work, speak as ${senderName} (an individual, "I"), never as a multi-person team.`;

  const meta: string[] = [];
  if (input.projectTitle) meta.push(`Project title: ${input.projectTitle}`);
  if (input.clientName) meta.push(`Client contact: ${input.clientName}`);
  if (input.clientCompany) meta.push(`Client company: ${input.clientCompany}`);
  meta.push(`Prepared by (your name): ${senderName}`);
  meta.push(`Your company: ${senderCompany}`);
  meta.push(`Currency: ${currency}`);
  if (input.targetBudget) meta.push(`Approximate budget: ${currency} ${input.targetBudget.toLocaleString()}`);

  const user = `Write a complete, client-ready proposal based on this brief.

${meta.join("\n")}

BRIEF:
${input.description.trim()}`;

  return { system, user };
}
