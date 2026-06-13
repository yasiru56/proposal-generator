// ============================================================
//  Domain types for proposals
// ============================================================

export type ProposalStatus =
  | "draft" // created, not yet shared
  | "sent" // link shared with client
  | "viewed" // client opened the page
  | "signed" // client signed
  | "paid" // client paid
  | "completed"; // signed + paid (or signed when no payment required)

/** A single content section of the proposal body. */
export interface ProposalSection {
  id: string;
  heading: string;
  /** Plain text / lightweight markdown. Paragraphs separated by blank lines.
   *  "- " prefixed lines render as bullet list items. */
  body: string;
}

/** A pricing line item. `amount` is in the smallest currency unit (cents). */
export interface PricingItem {
  id: string;
  name: string;
  description?: string;
  amount: number; // cents, per unit
  quantity: number;
}

/** The structured, editable content of a proposal (stored as JSONB). */
export interface ProposalContent {
  coverTitle: string;
  coverSubtitle?: string;
  /** Client / company the proposal is prepared for. */
  preparedFor: string;
  /** The sender (freelancer / agency) preparing it. */
  preparedBy: string;
  sections: ProposalSection[];
  pricing: {
    items: PricingItem[];
    /** Optional note shown under the pricing table (e.g. taxes, validity). */
    note?: string;
  };
  /** Terms & conditions / agreement text. */
  terms?: string;
  /** Call-to-action label on the sign button, e.g. "Approve & Sign". */
  ctaLabel?: string;
}

/** A full proposal row as stored in the database.
 *  Declared as a `type` (not `interface`) so it satisfies the
 *  `Record<string, unknown>` constraint the Supabase typed client requires. */
export type Proposal = {
  id: string;
  user_id: string;
  public_id: string;
  title: string;
  client_name: string | null;
  client_email: string | null;
  sender_name: string | null;
  sender_company: string | null;
  content: ProposalContent;
  status: ProposalStatus;
  currency: string; // ISO 4217 lowercase, e.g. "usd"
  amount_total: number; // cents — sum of pricing items
  require_payment: boolean;
  payment_amount: number; // cents — amount actually charged (may be a deposit)
  // signing
  signer_name: string | null;
  signer_email: string | null;
  signed_at: string | null;
  signature_image: string | null; // data URL (drawn signature)
  signature_typed: string | null; // typed-name fallback
  viewed_at: string | null;
  // payment
  stripe_session_id: string | null;
  stripe_payment_intent_id: string | null;
  paid_at: string | null;
  amount_paid: number | null;
  created_at: string;
  updated_at: string;
};

/** The client-safe subset returned to the public (unauthenticated) proposal page. */
export type PublicProposal = Omit<Proposal, "user_id" | "client_email">;

/** Helpers ------------------------------------------------- */

export function pricingTotal(content: ProposalContent): number {
  return content.pricing.items.reduce(
    (sum, item) => sum + Math.round(item.amount) * (item.quantity || 1),
    0,
  );
}

export function formatMoney(cents: number, currency = "usd"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: Number.isInteger(cents / 100) ? 0 : 2,
  }).format((cents || 0) / 100);
}

export const STATUS_META: Record<
  ProposalStatus,
  { label: string; className: string }
> = {
  draft: { label: "Draft", className: "bg-zinc-100 text-zinc-600" },
  sent: { label: "Sent", className: "bg-blue-100 text-blue-700" },
  viewed: { label: "Viewed", className: "bg-amber-100 text-amber-700" },
  signed: { label: "Signed", className: "bg-violet-100 text-violet-700" },
  paid: { label: "Paid", className: "bg-emerald-100 text-emerald-700" },
  completed: { label: "Completed", className: "bg-emerald-100 text-emerald-700" },
};
