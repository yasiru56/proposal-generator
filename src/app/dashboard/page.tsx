import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/StatusBadge";
import { formatMoney, type Proposal } from "@/types/proposal";

export const dynamic = "force-dynamic";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: proposals } = await supabase
    .from("proposals")
    .select("*")
    .order("created_at", { ascending: false });

  const list = (proposals ?? []) as Proposal[];

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Proposals
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            {list.length === 0
              ? "Create your first AI-generated proposal."
              : `${list.length} proposal${list.length === 1 ? "" : "s"}.`}
          </p>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="card flex flex-col items-center justify-center gap-4 px-6 py-20 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-2xl text-brand-600">
            ✦
          </div>
          <div>
            <h2 className="text-lg font-semibold text-zinc-900">
              No proposals yet
            </h2>
            <p className="mt-1 max-w-sm text-sm text-zinc-500">
              Describe what you need in a sentence or two and let Claude draft a
              polished, client-ready proposal for you.
            </p>
          </div>
          <Link href="/dashboard/new" className="btn-primary btn-lg">
            Create your first proposal
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <Link
              key={p.id}
              href={`/dashboard/proposals/${p.id}`}
              className="card group flex flex-col gap-3 p-5 transition hover:border-brand-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <StatusBadge status={p.status} />
                <span className="text-xs text-zinc-400">
                  {formatDate(p.created_at)}
                </span>
              </div>
              <h3 className="line-clamp-2 font-semibold text-zinc-900 group-hover:text-brand-700">
                {p.title}
              </h3>
              <div className="mt-auto flex items-center justify-between border-t border-zinc-100 pt-3 text-sm">
                <span className="truncate text-zinc-500">
                  {p.client_name || "No client set"}
                </span>
                <span className="font-semibold text-zinc-900">
                  {formatMoney(p.amount_total, p.currency)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
