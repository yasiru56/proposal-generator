import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  pricingTotal,
  type Proposal,
  type ProposalContent,
} from "@/types/proposal";

export const runtime = "nodejs";

const ContentSchema = z.object({
  coverTitle: z.string(),
  coverSubtitle: z.string().optional(),
  preparedFor: z.string(),
  preparedBy: z.string(),
  sections: z.array(
    z.object({ id: z.string(), heading: z.string(), body: z.string() }),
  ),
  pricing: z.object({
    items: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        description: z.string().optional(),
        amount: z.number().int().nonnegative(),
        quantity: z.number().int().positive(),
      }),
    ),
    note: z.string().optional(),
  }),
  terms: z.string().optional(),
  ctaLabel: z.string().optional(),
});

const PatchSchema = z.object({
  title: z.string().optional(),
  client_name: z.string().nullable().optional(),
  client_email: z.string().nullable().optional(),
  sender_name: z.string().nullable().optional(),
  sender_company: z.string().nullable().optional(),
  status: z
    .enum(["draft", "sent", "viewed", "signed", "paid", "completed"])
    .optional(),
  currency: z.string().optional(),
  require_payment: z.boolean().optional(),
  payment_amount: z.number().int().nonnegative().optional(),
  content: ContentSchema.optional(),
});

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { supabase, user } = await requireUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let patch: z.infer<typeof PatchSchema>;
  try {
    patch = PatchSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const update: Partial<Proposal> = { ...patch } as Partial<Proposal>;

  // If content changed, recompute the total (and keep payment in sync if it
  // mirrored the total).
  if (patch.content) {
    const content = patch.content as ProposalContent;
    update.amount_total = pricingTotal(content);
    if (patch.payment_amount === undefined) {
      update.payment_amount = update.amount_total;
    }
  }

  const { data, error } = await supabase
    .from("proposals")
    .update(update)
    .eq("id", id)
    .eq("user_id", user.id) // belt-and-suspenders alongside RLS
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ proposal: data });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { supabase, user } = await requireUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase
    .from("proposals")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
