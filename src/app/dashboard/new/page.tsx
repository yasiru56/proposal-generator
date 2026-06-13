import Link from "next/link";
import { NewProposalForm } from "@/components/dashboard/NewProposalForm";

export default function NewProposalPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/dashboard"
        className="text-sm text-zinc-500 transition hover:text-zinc-800"
      >
        ← Back to proposals
      </Link>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900">
        New proposal
      </h1>
      <p className="mb-6 mt-1 text-sm text-zinc-500">
        Give Claude a short brief and it&apos;ll draft a complete, editable
        proposal you can send in minutes.
      </p>
      <NewProposalForm />
    </div>
  );
}
