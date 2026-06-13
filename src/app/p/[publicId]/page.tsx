import { cache } from "react";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { ProposalView } from "@/components/ProposalView";
import { SignAndPay } from "@/components/public/SignAndPay";
import type { Proposal } from "@/types/proposal";

export const dynamic = "force-dynamic";

const getProposal = cache(async (publicId: string): Promise<Proposal | null> => {
  const admin = createAdminClient();
  const { data } = await admin
    .from("proposals")
    .select("*")
    .eq("public_id", publicId)
    .single();
  return (data as Proposal) ?? null;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await params;
  const p = await getProposal(publicId);
  return {
    title: p ? `${p.content.coverTitle} — Proposal` : "Proposal",
    robots: { index: false }, // shareable links shouldn't be indexed
  };
}

export default async function PublicProposalPage({
  params,
  searchParams,
}: {
  params: Promise<{ publicId: string }>;
  searchParams: Promise<{ paid?: string; session_id?: string; canceled?: string }>;
}) {
  const { publicId } = await params;
  const sp = await searchParams;
  const proposal = await getProposal(publicId);
  if (!proposal) notFound();

  // Mark "viewed" the first time a client opens a sent proposal.
  if (proposal.status === "sent") {
    const admin = createAdminClient();
    await admin
      .from("proposals")
      .update({ status: "viewed", viewed_at: new Date().toISOString() })
      .eq("public_id", publicId);
  }

  const date = new Date(proposal.created_at).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const paid = sp.paid === "1";

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <ProposalView
          content={proposal.content}
          currency={proposal.currency}
          date={date}
        />

        <SignAndPay
          publicId={proposal.public_id}
          requirePayment={proposal.require_payment}
          paymentAmount={proposal.payment_amount}
          currency={proposal.currency}
          ctaLabel={proposal.content.ctaLabel || "Approve & Sign"}
          signedAt={proposal.signed_at}
          paidAt={proposal.paid_at}
          justPaidSessionId={paid ? (sp.session_id ?? null) : null}
          canceled={sp.canceled === "1"}
        />

        <footer className="mt-8 text-center text-xs text-zinc-400">
          Powered by{" "}
          <span className="font-semibold text-brand-600">✦ Proposable</span>
        </footer>
      </div>
    </div>
  );
}
