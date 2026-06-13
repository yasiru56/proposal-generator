import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { generateProposalContent } from "@/lib/gemini";
import { newPublicId } from "@/lib/utils";
import { pricingTotal } from "@/types/proposal";

// Claude generation can take a while — give the function room (Vercel).
export const maxDuration = 300;
export const runtime = "nodejs";

const BodySchema = z.object({
  description: z.string().min(10, "Add a bit more detail to the brief."),
  projectTitle: z.string().optional(),
  clientName: z.string().optional(),
  clientCompany: z.string().optional(),
  clientEmail: z.string().email().optional().or(z.literal("")),
  senderName: z.string().optional(),
  senderCompany: z.string().optional(),
  currency: z.string().optional(),
  targetBudget: z.number().positive().optional(),
  requirePayment: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: z.infer<typeof BodySchema>;
  try {
    body = BodySchema.parse(await req.json());
  } catch (e) {
    const msg =
      e instanceof z.ZodError ? e.issues[0]?.message : "Invalid request body";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  let content;
  try {
    content = await generateProposalContent({
      description: body.description,
      projectTitle: body.projectTitle,
      clientName: body.clientName,
      clientCompany: body.clientCompany,
      senderName: body.senderName,
      senderCompany: body.senderCompany,
      currency: body.currency,
      targetBudget: body.targetBudget,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Generation failed";
    return NextResponse.json({ error: msg }, { status: 502 });
  }

  const currency = (body.currency || "usd").toLowerCase();
  const amountTotal = pricingTotal(content);
  const publicId = newPublicId();

  const { data, error } = await supabase
    .from("proposals")
    .insert({
      user_id: user.id,
      public_id: publicId,
      title: content.coverTitle || body.projectTitle || "Untitled proposal",
      client_name: body.clientName || null,
      client_email: body.clientEmail || null,
      sender_name: body.senderName || null,
      sender_company: body.senderCompany || null,
      content,
      status: "draft",
      currency,
      amount_total: amountTotal,
      require_payment: body.requirePayment ?? true,
      payment_amount: amountTotal,
    })
    .select("id, public_id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ id: data.id, public_id: data.public_id });
}
