"use client";

import { useEffect, useState } from "react";
import { SignaturePad } from "./SignaturePad";
import { SuccessOverlay } from "./SuccessOverlay";
import { formatMoney } from "@/types/proposal";

type Props = {
  publicId: string;
  requirePayment: boolean;
  paymentAmount: number; // cents
  currency: string;
  ctaLabel: string;
  signedAt: string | null;
  paidAt: string | null;
  justPaidSessionId: string | null;
  canceled: boolean;
};

export function SignAndPay({
  publicId,
  requirePayment,
  paymentAmount,
  currency,
  ctaLabel,
  signedAt,
  paidAt,
  justPaidSessionId,
  canceled,
}: Props) {
  const [signed, setSigned] = useState(Boolean(signedAt));
  const [paid, setPaid] = useState(Boolean(paidAt));
  const [celebrate, setCelebrate] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [method, setMethod] = useState<"draw" | "type">("draw");
  const [signerName, setSignerName] = useState("");
  const [signerEmail, setSignerEmail] = useState("");
  const [drawn, setDrawn] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(
    canceled ? "Payment was canceled — you can try again any time." : null,
  );

  const completed = paid || (signed && !requirePayment);

  // Confirm a Stripe redirect-back, even if the webhook hasn't fired yet.
  useEffect(() => {
    if (!justPaidSessionId || paid) return;
    (async () => {
      try {
        const res = await fetch(`/api/public/${publicId}/confirm`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: justPaidSessionId }),
        });
        const data = await res.json();
        if (data.paid) {
          setPaid(true);
          setSigned(true);
          setCelebrate(true);
          window.history.replaceState({}, "", `/p/${publicId}`);
        }
      } catch {
        /* webhook will reconcile */
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [justPaidSessionId]);

  async function startPayment() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/public/${publicId}/checkout`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.status === 503) {
        // Payments not configured — signature is still recorded.
        setNotice(
          "Your signature has been recorded. Payment isn't set up on this account yet.",
        );
        setCelebrate(true);
        return;
      }
      if (!res.ok) throw new Error(data.error || "Could not start checkout");
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout");
    } finally {
      setBusy(false);
    }
  }

  async function submitSign() {
    setError(null);
    if (signerName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    const signatureImage = method === "draw" ? drawn : null;
    const signatureTyped = method === "type" ? signerName : null;
    if (method === "draw" && !signatureImage) {
      setError("Please draw your signature, or switch to typing it.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(`/api/public/${publicId}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signerName,
          signerEmail,
          signatureImage,
          signatureTyped,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not record signature");

      setSigned(true);
      setModalOpen(false);

      if (data.requirePayment) {
        await startPayment();
      } else {
        setCelebrate(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {/* Sticky action bar */}
      <div className="sticky bottom-0 z-30 mt-8">
        <div className="rounded-2xl border border-zinc-200 bg-white/95 p-4 shadow-lg backdrop-blur sm:p-5">
          {completed ? (
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-500/10 text-accent-600">
                ✓
              </span>
              <div>
                <div className="font-semibold text-zinc-900">
                  {paid ? "Signed & paid — thank you!" : "Signed — thank you!"}
                </div>
                <div className="text-sm text-zinc-500">
                  {paid
                    ? "Your agreement is complete. A receipt has been sent by Stripe."
                    : "Your acceptance has been recorded."}
                </div>
              </div>
            </div>
          ) : signed && requirePayment ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-zinc-900">
                  You&apos;ve signed — one step left
                </div>
                <div className="text-sm text-zinc-500">
                  Complete payment to finalize your agreement.
                </div>
              </div>
              <button
                onClick={startPayment}
                disabled={busy}
                className="btn-primary btn-lg"
              >
                {busy ? "Redirecting…" : `Pay ${formatMoney(paymentAmount, currency)}`}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-zinc-900">
                  Ready to move forward?
                </div>
                <div className="text-sm text-zinc-500">
                  Review the proposal above, then approve and sign.
                </div>
              </div>
              <button
                onClick={() => setModalOpen(true)}
                className="btn-primary btn-lg"
              >
                {ctaLabel || "Approve & Sign"}
              </button>
            </div>
          )}
          {notice && <p className="mt-3 text-sm text-amber-700">{notice}</p>}
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </div>
      </div>

      {/* Sign modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-zinc-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !busy && setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-2xl bg-white p-6 shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-zinc-900">Sign to approve</h2>
            <p className="mt-1 text-sm text-zinc-500">
              By signing, you agree to the terms of this proposal.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label className="label">Full name</label>
                <input
                  className="input"
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  placeholder="Jordan Smith"
                />
              </div>
              <div>
                <label className="label">Email (optional)</label>
                <input
                  type="email"
                  className="input"
                  value={signerEmail}
                  onChange={(e) => setSignerEmail(e.target.value)}
                  placeholder="jordan@company.com"
                />
              </div>

              <div>
                <div className="mb-2 flex rounded-lg bg-zinc-100 p-1 text-sm font-medium">
                  <button
                    type="button"
                    onClick={() => setMethod("draw")}
                    className={`flex-1 rounded-md px-3 py-1.5 transition ${
                      method === "draw"
                        ? "bg-white text-zinc-900 shadow-sm"
                        : "text-zinc-500"
                    }`}
                  >
                    Draw
                  </button>
                  <button
                    type="button"
                    onClick={() => setMethod("type")}
                    className={`flex-1 rounded-md px-3 py-1.5 transition ${
                      method === "type"
                        ? "bg-white text-zinc-900 shadow-sm"
                        : "text-zinc-500"
                    }`}
                  >
                    Type
                  </button>
                </div>

                {method === "draw" ? (
                  <SignaturePad onChange={setDrawn} />
                ) : (
                  <div className="rounded-lg border border-zinc-300 bg-white px-4 py-6">
                    <span className="font-serif text-3xl italic text-zinc-900">
                      {signerName || "Your name"}
                    </span>
                  </div>
                )}
              </div>

              {error && <p className="text-sm text-red-600">{error}</p>}

              <button
                onClick={submitSign}
                disabled={busy}
                className="btn-primary btn-lg w-full"
              >
                {busy
                  ? "Please wait…"
                  : requirePayment
                    ? "Agree, sign & continue to payment"
                    : "Agree & sign"}
              </button>
            </div>
          </div>
        </div>
      )}

      {celebrate && (
        <SuccessOverlay
          title={paid ? "You're all set! 🎉" : "Signed & sealed! 🎉"}
          subtitle={
            paid
              ? "Thank you — your proposal is signed and paid. We'll be in touch shortly."
              : "Thank you for approving the proposal. We'll be in touch shortly."
          }
          onClose={() => setCelebrate(false)}
        />
      )}
    </>
  );
}
