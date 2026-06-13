"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SENDER_PROFILE } from "@/lib/sender-profile";

const DRAFT_STEPS = [
  "Reading your brief…",
  "Structuring the proposal…",
  "Writing the executive summary…",
  "Defining scope & deliverables…",
  "Pricing the engagement…",
  "Polishing the final copy…",
];

const CURRENCIES = ["usd", "eur", "gbp", "cad", "aud"];

export function NewProposalForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);

  const [form, setForm] = useState({
    description: "",
    projectTitle: "",
    clientName: "",
    clientEmail: "",
    senderName: SENDER_PROFILE.name,
    senderCompany: SENDER_PROFILE.company,
    currency: "usd",
    targetBudget: "",
    requirePayment: true,
  });

  // Cycle through the drafting steps while we wait on Claude.
  useEffect(() => {
    if (!loading) return;
    const t = setInterval(
      () => setStep((s) => Math.min(s + 1, DRAFT_STEPS.length - 1)),
      4000,
    );
    return () => clearInterval(t);
  }, [loading]);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (form.description.trim().length < 10) {
      setError("Add a sentence or two describing what this proposal is for.");
      return;
    }
    setLoading(true);
    setStep(0);
    try {
      const res = await fetch("/api/proposals/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: form.description,
          projectTitle: form.projectTitle || undefined,
          clientName: form.clientName || undefined,
          clientEmail: form.clientEmail || undefined,
          senderName: form.senderName || undefined,
          senderCompany: form.senderCompany || undefined,
          currency: form.currency,
          targetBudget: form.targetBudget
            ? Number(form.targetBudget)
            : undefined,
          requirePayment: form.requirePayment,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");
      router.push(`/dashboard/proposals/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="card flex flex-col items-center justify-center gap-6 px-6 py-20 text-center">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-brand-200 opacity-60" />
          <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 text-2xl text-white">
            ✦
          </span>
        </div>
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">
            Claude is drafting your proposal
          </h2>
          <p className="mt-2 text-sm text-brand-600 transition-all">
            {DRAFT_STEPS[step]}
          </p>
        </div>
        <div className="h-1.5 w-56 overflow-hidden rounded-full bg-zinc-100">
          <div
            className="h-full rounded-full bg-brand-500 transition-all duration-700"
            style={{ width: `${((step + 1) / DRAFT_STEPS.length) * 100}%` }}
          />
        </div>
        <p className="text-xs text-zinc-400">
          This usually takes 20–40 seconds with Opus 4.8.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="card p-6">
        <label className="label" htmlFor="description">
          What is this proposal for? <span className="text-red-500">*</span>
        </label>
        <p className="mb-2 text-xs text-zinc-500">
          One or two paragraphs is plenty — who the client is, what you&apos;ll
          do, and roughly the scope. Claude turns this into a full proposal.
        </p>
        <textarea
          id="description"
          rows={6}
          className="input resize-y"
          placeholder="e.g. A 6-week brand & website redesign for Northwind Coffee, a specialty roaster opening their second location. They need a refreshed identity, a Shopify storefront, and launch assets. Budget is around $18k."
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
        />
      </div>

      <div className="card grid gap-5 p-6 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <h3 className="text-sm font-semibold text-zinc-700">
            Details <span className="font-normal text-zinc-400">(optional)</span>
          </h3>
        </div>
        <div>
          <label className="label" htmlFor="projectTitle">
            Project title
          </label>
          <input
            id="projectTitle"
            className="input"
            placeholder="Brand & Website Redesign"
            value={form.projectTitle}
            onChange={(e) => update("projectTitle", e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="clientName">
            Client name / company
          </label>
          <input
            id="clientName"
            className="input"
            placeholder="Northwind Coffee"
            value={form.clientName}
            onChange={(e) => update("clientName", e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="clientEmail">
            Client email
          </label>
          <input
            id="clientEmail"
            type="email"
            className="input"
            placeholder="hello@northwind.co"
            value={form.clientEmail}
            onChange={(e) => update("clientEmail", e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="senderCompany">
            Your company
          </label>
          <input
            id="senderCompany"
            className="input"
            placeholder="Studio Atlas"
            value={form.senderCompany}
            onChange={(e) => update("senderCompany", e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="senderName">
            Your name
          </label>
          <input
            id="senderName"
            className="input"
            placeholder="Alex Rivera"
            value={form.senderName}
            onChange={(e) => update("senderName", e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="currency">
              Currency
            </label>
            <select
              id="currency"
              className="input"
              value={form.currency}
              onChange={(e) => update("currency", e.target.value)}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="targetBudget">
              Budget
            </label>
            <input
              id="targetBudget"
              type="number"
              min={0}
              className="input"
              placeholder="18000"
              value={form.targetBudget}
              onChange={(e) => update("targetBudget", e.target.value)}
            />
          </div>
        </div>
        <label className="flex items-center gap-3 sm:col-span-2">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-zinc-300 text-brand-600 focus:ring-brand-500"
            checked={form.requirePayment}
            onChange={(e) => update("requirePayment", e.target.checked)}
          />
          <span className="text-sm text-zinc-700">
            Require payment after the client signs
          </span>
        </label>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <button
          type="submit"
          className="btn-primary btn-lg"
          disabled={loading}
        >
          ✦ Generate proposal
        </button>
      </div>
    </form>
  );
}
