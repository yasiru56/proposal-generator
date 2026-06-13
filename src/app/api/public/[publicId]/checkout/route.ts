import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe, stripeConfigured } from "@/lib/stripe";
import { getSiteUrl } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ publicId: string }> },
) {
  const { publicId } = await params;

  if (!stripeConfigured()) {
    return NextResponse.json(
      { error: "Payments are not configured yet." },
      { status: 503 },
    );
  }

  const admin = createAdminClient();
  const { data: proposal, error } = await admin
    .from("proposals")
    .select(
      "id, title, currency, payment_amount, require_payment, signed_at, paid_at",
    )
    .eq("public_id", publicId)
    .single();

  if (error || !proposal) {
    return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
  }
  if (!proposal.require_payment) {
    return NextResponse.json(
      { error: "This proposal does not require payment." },
      { status: 400 },
    );
  }
  if (!proposal.signed_at) {
    return NextResponse.json(
      { error: "Please sign the proposal before paying." },
      { status: 400 },
    );
  }
  if (proposal.paid_at) {
    return NextResponse.json({ error: "Already paid." }, { status: 409 });
  }
  if (!proposal.payment_amount || proposal.payment_amount < 50) {
    return NextResponse.json(
      { error: "Invalid payment amount." },
      { status: 400 },
    );
  }

  const site = getSiteUrl();
  const stripe = getStripe();

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: proposal.currency || "usd",
          unit_amount: proposal.payment_amount,
          product_data: { name: proposal.title || "Proposal" },
        },
      },
    ],
    success_url: `${site}/p/${publicId}?paid=1&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${site}/p/${publicId}?canceled=1`,
    metadata: { proposal_id: proposal.id, public_id: publicId },
  });

  await admin
    .from("proposals")
    .update({ stripe_session_id: session.id })
    .eq("public_id", publicId);

  return NextResponse.json({ url: session.url });
}
