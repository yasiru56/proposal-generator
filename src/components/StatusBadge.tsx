import { STATUS_META, type ProposalStatus } from "@/types/proposal";

export function StatusBadge({ status }: { status: ProposalStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.draft;
  return <span className={`badge ${meta.className}`}>{meta.label}</span>;
}
