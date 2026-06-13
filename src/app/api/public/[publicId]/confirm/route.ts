import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe, stripeConfigured } from "@/lib/stripe";

export const runtime = "nodejs";

const BodySchema = z.object({ sessionId: z.string().min(1) });

/**
 * Confirms a Stripe Checkout session and marks the proposal paid.
 * The webhook is the source of truth in production; this endpoint lets the
 * success page reflect payment immediately on redirect (and works in local
 * dev without a webhook configured).
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ publicId: string }> },
) {
  const { publicId } = await params;
  if (!stripeConfigured()) {
    return NextResponse.json({ paid: false }, { status: 200 });
  }

  let body: z.infer<typeof BodySchema>;
  try {
    body = BodySchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(body.sessionId);

  if (session.metadata?.public_id !== publicId) {
    return NextResponse.json({ error: "Session mismatch" }, { status: 400 });
  }
  if (session.payment_status !== "paid") {
    return NextResponse.json({ paid: false });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("proposals")
    .update({
      paid_at: new Date().toISOString(),
      amount_paid: session.amount_total ?? null,
      stripe_payment_intent_id:
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : null,
      status: "completed",
    })
    .eq("public_id", publicId)
    .select("status")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ paid: true, status: data.status });
}
