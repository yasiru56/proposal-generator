import { Fragment } from "react";
import {
  formatMoney,
  pricingTotal,
  type ProposalContent,
} from "@/types/proposal";

/** Render a section body: blank-line-separated paragraphs, with consecutive
 *  "- " lines grouped into bullet lists. */
function SectionBody({ body }: { body: string }) {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const blocks: { type: "p" | "ul"; items: string[] }[] = [];

  for (const raw of lines) {
    const line = raw.trimEnd();
    const isBullet = /^\s*[-*•]\s+/.test(line);
    if (isBullet) {
      const text = line.replace(/^\s*[-*•]\s+/, "");
      const last = blocks[blocks.length - 1];
      if (last && last.type === "ul") last.items.push(text);
      else blocks.push({ type: "ul", items: [text] });
    } else if (line.trim() === "") {
      // paragraph break — handled by grouping below
      const last = blocks[blocks.length - 1];
      if (last && last.type === "p") blocks.push({ type: "p", items: [] });
    } else {
      const last = blocks[blocks.length - 1];
      if (last && last.type === "p" && last.items.length === 0)
        last.items.push(line);
      else if (last && last.type === "p") last.items[0] += " " + line;
      else blocks.push({ type: "p", items: [line] });
    }
  }

  return (
    <div className="space-y-3 text-[15px] leading-relaxed text-zinc-700">
      {blocks
        .filter((b) => b.items.join("").trim() !== "")
        .map((b, i) =>
          b.type === "ul" ? (
            <ul key={i} className="space-y-1.5">
              {b.items.map((it, j) => (
                <li key={j} className="flex gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                  <span>{it}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p key={i}>{b.items.join(" ")}</p>
          ),
        )}
    </div>
  );
}

export function ProposalView({
  content,
  currency = "usd",
  date,
}: {
  content: ProposalContent;
  currency?: string;
  date?: string;
}) {
  const total = pricingTotal(content);

  return (
    <article className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
      {/* Cover */}
      <header className="relative overflow-hidden bg-brand-700 px-8 py-12 text-white sm:px-12 sm:py-16">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(40rem 40rem at 90% -20%, rgba(16,185,129,0.45), transparent 60%), radial-gradient(40rem 40rem at -10% 120%, rgba(255,255,255,0.25), transparent 55%)",
          }}
        />
        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs font-medium uppercase tracking-wider text-brand-200">
            <span>Prepared for {content.preparedFor}</span>
            {date && <span>{date}</span>}
          </div>
          <h1 className="mt-4 max-w-3xl font-serif text-4xl leading-tight sm:text-5xl">
            {content.coverTitle}
          </h1>
          {content.coverSubtitle && (
            <p className="mt-4 max-w-2xl text-lg text-brand-100">
              {content.coverSubtitle}
            </p>
          )}
          <p className="mt-8 text-sm text-brand-200">
            Prepared by{" "}
            <span className="font-semibold text-white">
              {content.preparedBy}
            </span>
          </p>
        </div>
      </header>

      {/* Body */}
      <div className="space-y-12 px-8 py-12 sm:px-12 sm:py-14">
        {content.sections.map((s, i) => (
          <section key={s.id || i}>
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                {i + 1}
              </span>
              <h2 className="font-serif text-2xl text-zinc-900">{s.heading}</h2>
            </div>
            <div className="pl-10">
              <SectionBody body={s.body} />
            </div>
          </section>
        ))}

        {/* Pricing */}
        {content.pricing.items.length > 0 && (
          <section>
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                $
              </span>
              <h2 className="font-serif text-2xl text-zinc-900">Investment</h2>
            </div>
            <div className="overflow-hidden rounded-xl border border-zinc-200 sm:ml-10">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-zinc-100">
                  {content.pricing.items.map((item, i) => (
                    <tr key={item.id || i}>
                      <td className="px-5 py-4 align-top">
                        <div className="font-medium text-zinc-900">
                          {item.name}
                          {item.quantity > 1 && (
                            <span className="ml-1 text-zinc-400">
                              × {item.quantity}
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <div className="mt-0.5 text-zinc-500">
                            {item.description}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right align-top font-medium text-zinc-900">
                        {formatMoney(item.amount * item.quantity, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-zinc-200 bg-zinc-50">
                    <td className="px-5 py-4 text-sm font-semibold uppercase tracking-wide text-zinc-500">
                      Total
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right text-lg font-bold text-zinc-900">
                      {formatMoney(total, currency)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
            {content.pricing.note && (
              <p className="mt-3 text-xs text-zinc-400 sm:ml-10">
                {content.pricing.note}
              </p>
            )}
          </section>
        )}

        {/* Terms */}
        {content.terms && (
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-400">
              Terms &amp; Conditions
            </h2>
            <div className="space-y-2 text-sm leading-relaxed text-zinc-500">
              {content.terms.split(/\n{2,}/).map((para, i) => (
                <Fragment key={i}>
                  <p>{para}</p>
                </Fragment>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
