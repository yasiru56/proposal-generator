"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ProposalView } from "@/components/ProposalView";
import { StatusBadge } from "@/components/StatusBadge";
import {
  formatMoney,
  pricingTotal,
  type Proposal,
  type ProposalContent,
  type ProposalStatus,
} from "@/types/proposal";

export function ProposalEditor({ initial }: { initial: Proposal }) {
  const router = useRouter();

  const [content, setContent] = useState<ProposalContent>(initial.content);
  const [clientEmail, setClientEmail] = useState(initial.client_email ?? "");
  const [currency, setCurrency] = useState(initial.currency);
  const [requirePayment, setRequirePayment] = useState(initial.require_payment);
  const [paymentDollars, setPaymentDollars] = useState(
    ((initial.payment_amount || 0) / 100).toString(),
  );
  const [status, setStatus] = useState<ProposalStatus>(initial.status);

  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState("");

  useEffect(() => {
    setShareUrl(`${window.location.origin}/p/${initial.public_id}`);
  }, [initial.public_id]);

  const total = useMemo(() => pricingTotal(content), [content]);

  function touch() {
    setDirty(true);
  }

  function patchContent(patch: Partial<ProposalContent>) {
    setContent((c) => ({ ...c, ...patch }));
    touch();
  }

  function updateSection(i: number, key: "heading" | "body", value: string) {
    setContent((c) => {
      const sections = c.sections.map((s, idx) =>
        idx === i ? { ...s, [key]: value } : s,
      );
      return { ...c, sections };
    });
    touch();
  }

  function addSection() {
    setContent((c) => ({
      ...c,
      sections: [
        ...c.sections,
        { id: `section-${c.sections.length + 1}`, heading: "New section", body: "" },
      ],
    }));
    touch();
  }

  function removeSection(i: number) {
    setContent((c) => ({
      ...c,
      sections: c.sections.filter((_, idx) => idx !== i),
    }));
    touch();
  }

  function updateItem(
    i: number,
    key: "name" | "description" | "amount" | "quantity",
    value: string,
  ) {
    setContent((c) => {
      const items = c.pricing.items.map((it, idx) => {
        if (idx !== i) return it;
        if (key === "amount")
          return { ...it, amount: Math.max(0, Math.round(Number(value) * 100)) };
        if (key === "quantity")
          return { ...it, quantity: Math.max(1, Math.round(Number(value) || 1)) };
        return { ...it, [key]: value };
      });
      return { ...c, pricing: { ...c.pricing, items } };
    });
    touch();
  }

  function addItem() {
    setContent((c) => ({
      ...c,
      pricing: {
        ...c.pricing,
        items: [
          ...c.pricing.items,
          {
            id: `item-${c.pricing.items.length + 1}`,
            name: "New line item",
            amount: 0,
            quantity: 1,
          },
        ],
      },
    }));
    touch();
  }

  function removeItem(i: number) {
    setContent((c) => ({
      ...c,
      pricing: {
        ...c.pricing,
        items: c.pricing.items.filter((_, idx) => idx !== i),
      },
    }));
    touch();
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/proposals/${initial.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: content.coverTitle,
          client_name: content.preparedFor || null,
          client_email: clientEmail || null,
          sender_company: content.preparedBy || null,
          currency,
          require_payment: requirePayment,
          payment_amount: Math.max(0, Math.round(Number(paymentDollars) * 100)),
          content,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setDirty(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function markSent() {
    const res = await fetch(`/api/proposals/${initial.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "sent" }),
    });
    if (res.ok) {
      setStatus("sent");
      router.refresh();
    }
  }

  async function remove() {
    if (!confirm("Delete this proposal? This cannot be undone.")) return;
    const res = await fetch(`/api/proposals/${initial.id}`, { method: "DELETE" });
    if (res.ok) router.push("/dashboard");
  }

  function copyLink() {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const previewContent: ProposalContent = { ...content };

  return (
    <div className="mt-3">
      {/* Action bar */}
      <div className="sticky top-16 z-20 -mx-4 mb-6 border-b border-zinc-200 bg-[var(--background)]/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={status} />
          <div className="flex flex-1 items-center gap-2">
            <input
              readOnly
              value={shareUrl}
              className="input h-9 max-w-md flex-1 bg-zinc-50 text-xs"
              onFocus={(e) => e.currentTarget.select()}
            />
            <button onClick={copyLink} className="btn-secondary h-9 whitespace-nowrap">
              {copied ? "Copied!" : "Copy link"}
            </button>
            <a
              href={shareUrl || "#"}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary h-9 whitespace-nowrap"
            >
              Open ↗
            </a>
          </div>
          <div className="flex items-center gap-2">
            {status === "draft" && (
              <button onClick={markSent} className="btn-ghost h-9">
                Mark as sent
              </button>
            )}
            <button onClick={remove} className="btn-ghost h-9 text-red-600 hover:bg-red-50">
              Delete
            </button>
            <button
              onClick={save}
              disabled={saving || !dirty}
              className="btn-primary h-9"
            >
              {saving ? "Saving…" : dirty ? "Save changes" : "Saved"}
            </button>
          </div>
        </div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,420px)_1fr]">
        {/* Editor */}
        <div className="space-y-5">
          <div className="card space-y-4 p-5">
            <h3 className="text-sm font-semibold text-zinc-700">Overview</h3>
            <Field label="Proposal title">
              <input
                className="input"
                value={content.coverTitle}
                onChange={(e) => patchContent({ coverTitle: e.target.value })}
              />
            </Field>
            <Field label="Subtitle">
              <input
                className="input"
                value={content.coverSubtitle ?? ""}
                onChange={(e) => patchContent({ coverSubtitle: e.target.value })}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Prepared for">
                <input
                  className="input"
                  value={content.preparedFor}
                  onChange={(e) => patchContent({ preparedFor: e.target.value })}
                />
              </Field>
              <Field label="Prepared by">
                <input
                  className="input"
                  value={content.preparedBy}
                  onChange={(e) => patchContent({ preparedBy: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Client email">
              <input
                type="email"
                className="input"
                value={clientEmail}
                onChange={(e) => {
                  setClientEmail(e.target.value);
                  touch();
                }}
              />
            </Field>
          </div>

          {/* Sections */}
          <div className="card space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-700">Sections</h3>
              <button onClick={addSection} className="btn-ghost h-8 text-xs">
                + Add section
              </button>
            </div>
            {content.sections.map((s, i) => (
              <div key={s.id || i} className="rounded-lg border border-zinc-200 p-3">
                <div className="mb-2 flex items-center gap-2">
                  <input
                    className="input h-9 font-medium"
                    value={s.heading}
                    onChange={(e) => updateSection(i, "heading", e.target.value)}
                  />
                  <button
                    onClick={() => removeSection(i)}
                    className="btn-ghost h-9 px-2 text-zinc-400 hover:text-red-600"
                    title="Remove section"
                  >
                    ✕
                  </button>
                </div>
                <textarea
                  rows={5}
                  className="input resize-y text-sm"
                  value={s.body}
                  onChange={(e) => updateSection(i, "body", e.target.value)}
                  placeholder="Use '- ' at the start of a line for bullets."
                />
              </div>
            ))}
          </div>

          {/* Pricing */}
          <div className="card space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-700">
                Pricing{" "}
                <span className="font-normal text-zinc-400">
                  ({formatMoney(total, currency)})
                </span>
              </h3>
              <button onClick={addItem} className="btn-ghost h-8 text-xs">
                + Add item
              </button>
            </div>
            {content.pricing.items.map((it, i) => (
              <div key={it.id || i} className="space-y-2 rounded-lg border border-zinc-200 p-3">
                <div className="flex items-center gap-2">
                  <input
                    className="input h-9 flex-1 font-medium"
                    value={it.name}
                    onChange={(e) => updateItem(i, "name", e.target.value)}
                  />
                  <button
                    onClick={() => removeItem(i)}
                    className="btn-ghost h-9 px-2 text-zinc-400 hover:text-red-600"
                  >
                    ✕
                  </button>
                </div>
                <input
                  className="input h-9 text-sm"
                  placeholder="Description (optional)"
                  value={it.description ?? ""}
                  onChange={(e) => updateItem(i, "description", e.target.value)}
                />
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-2 text-xs text-zinc-500">
                    Unit price
                    <input
                      type="number"
                      min={0}
                      className="input h-9"
                      value={(it.amount / 100).toString()}
                      onChange={(e) => updateItem(i, "amount", e.target.value)}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs text-zinc-500">
                    Qty
                    <input
                      type="number"
                      min={1}
                      className="input h-9"
                      value={it.quantity}
                      onChange={(e) => updateItem(i, "quantity", e.target.value)}
                    />
                  </label>
                </div>
              </div>
            ))}
            <Field label="Pricing note">
              <textarea
                rows={2}
                className="input resize-y text-sm"
                value={content.pricing.note ?? ""}
                onChange={(e) =>
                  patchContent({
                    pricing: { ...content.pricing, note: e.target.value },
                  })
                }
              />
            </Field>
          </div>

          {/* Terms + payment */}
          <div className="card space-y-4 p-5">
            <h3 className="text-sm font-semibold text-zinc-700">Terms & payment</h3>
            <Field label="Terms & conditions">
              <textarea
                rows={4}
                className="input resize-y text-sm"
                value={content.terms ?? ""}
                onChange={(e) => patchContent({ terms: e.target.value })}
              />
            </Field>
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-zinc-300 text-brand-600 focus:ring-brand-500"
                checked={requirePayment}
                onChange={(e) => {
                  setRequirePayment(e.target.checked);
                  touch();
                }}
              />
              <span className="text-sm text-zinc-700">
                Require payment after signing
              </span>
            </label>
            {requirePayment && (
              <div className="grid grid-cols-2 gap-3">
                <Field label="Amount to charge">
                  <input
                    type="number"
                    min={0}
                    className="input"
                    value={paymentDollars}
                    onChange={(e) => {
                      setPaymentDollars(e.target.value);
                      touch();
                    }}
                  />
                </Field>
                <Field label="Currency">
                  <select
                    className="input"
                    value={currency}
                    onChange={(e) => {
                      setCurrency(e.target.value);
                      touch();
                    }}
                  >
                    {["usd", "eur", "gbp", "cad", "aud"].map((c) => (
                      <option key={c} value={c}>
                        {c.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </Field>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentDollars((total / 100).toString());
                    touch();
                  }}
                  className="col-span-2 text-left text-xs text-brand-600 hover:underline"
                >
                  Set to proposal total ({formatMoney(total, currency)})
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Live preview */}
        <div>
          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-400">
            Live preview
          </div>
          <ProposalView content={previewContent} currency={currency} />
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <span className="label">{label}</span>
      {children}
    </div>
  );
}
