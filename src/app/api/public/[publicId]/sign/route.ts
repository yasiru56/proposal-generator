import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ProposalStatus } from "@/types/proposal";

export const runtime = "nodejs";

const BodySchema = z
  .object({
    signerName: z.string().min(2, "Please enter your full name."),
    // .nullish() accepts string | null | undefined — the page sends `null`
    // for whichever signature method you didn't use.
    signerEmail: z.string().email().or(z.literal("")).nullish(),
    signatureImage: z.string().nullish(), // data URL of drawn signature
    signatureTyped: z.string().nullish(), // typed-name fallback
  })
  .refine((d) => d.signatureImage || d.signatureTyped, {
    message: "A signature is required.",
  });

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ publicId: string }> },
) {
  const { publicId } = await params;

  let body: z.infer<typeof BodySchema>;
  try {
    body = BodySchema.parse(await req.json());
  } catch (e) {
    const msg =
      e instanceof z.ZodError ? e.issues[0]?.message : "Invalid request";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: proposal, error: fetchErr } = await admin
    .from("proposals")
    .select("id, status, require_payment, paid_at, signed_at")
    .eq("public_id", publicId)
    .single();

  if (fetchErr || !proposal) {
    return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
  }

  // Once paid, the agreement is locked.
  if (proposal.paid_at) {
    return NextResponse.json(
      { error: "This proposal has already been completed." },
      { status: 409 },
    );
  }

  const nextStatus: ProposalStatus =
    !proposal.require_payment || proposal.paid_at ? "completed" : "signed";

  const { data, error } = await admin
    .from("proposals")
    .update({
      signer_name: body.signerName,
      signer_email: body.signerEmail || null,
      signature_image: body.signatureImage || null,
      signature_typed: body.signatureTyped || null,
      signed_at: new Date().toISOString(),
      status: nextStatus,
    })
    .eq("public_id", publicId)
    .select("status, require_payment, payment_amount, currency")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    status: data.status,
    requirePayment: data.require_payment,
    paymentAmount: data.payment_amount,
    currency: data.currency,
  });
}
