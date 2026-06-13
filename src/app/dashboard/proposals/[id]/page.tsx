import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProposalEditor } from "@/components/dashboard/ProposalEditor";
import type { Proposal } from "@/types/proposal";

export const dynamic = "force-dynamic";

export default async function ManageProposalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("proposals")
    .select("*")
    .eq("id", id)
    .single();

  if (!data) notFound();

  return (
    <div>
      <Link
        href="/dashboard"
        className="text-sm text-zinc-500 transition hover:text-zinc-800"
      >
        ← Back to proposals
      </Link>
      <ProposalEditor initial={data as Proposal} />
    </div>
  );
}
