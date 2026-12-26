import Link from "next/link";
import type { ReactNode } from "react";
import { CLASSIFICATIONS, STATUSES, SENT_STATUSES } from "@/lib/constants";

export function PageHeader({ title, sub, actions, image }: { title: string; sub?: ReactNode; actions?: ReactNode; image?: string }) {
  if (image)
    return (
      <div className="relative mb-6 overflow-hidden rounded-2xl bg-ink">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="relative flex flex-wrap items-end justify-between gap-4 bg-gradient-to-l from-ink/90 to-ink/30 px-6 py-8 lg:px-8">
          <div>
            <h1 className="text-2xl font-semibold !text-white">{title}</h1>
            {sub && <p className="mt-1.5 max-w-2xl text-sm text-white/75">{sub}</p>}
          </div>
          {actions}
        </div>
      </div>
    );
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {sub && <p className="mt-1 max-w-2xl text-sm text-muted">{sub}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Panel({ title, action, children, className = "", pad = true }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`panel min-w-0 overflow-hidden ${className}`}>
      {title && (
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {action}
        </header>
      )}
      <div className={pad ? "p-5" : ""}>{children}</div>
    </section>
  );
}

const TONES: Record<string, string> = {
  blue: "bg-accent-soft text-accent",
  navy: "bg-ink text-white",
  green: "bg-ok-soft text-ok",
  amber: "bg-warn-soft text-warn",
  red: "bg-bad-soft text-bad",
  grey: "bg-paper text-muted border border-line",
};
export function Badge({ tone = "grey", children }: { tone?: string; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${TONES[tone]}`}>{children}</span>;
}

export function ClassBadge({ value }: { value: string }) {
  const c = CLASSIFICATIONS[value] ?? CLASSIFICATIONS.unknown;
  return <Badge tone={c.tone}><bdi>{c.label}</bdi></Badge>;
}

export function PriorityBadge({ p }: { p: string }) {
  return <Badge tone={p === "A" ? "navy" : p === "B" ? "blue" : p === "C" ? "amber" : "grey"}>Priority {p}</Badge>;
}

export function AppliedBadge({ status, sent }: { status?: string | null; sent?: boolean | null }) {
  const extra = status && status !== "Nicht beworben" && status !== "Beworben" ? STATUSES[status] : null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {sent || (status && SENT_STATUSES.includes(status)) ? <Badge tone="green">✓ BEWORBEN</Badge> : <Badge>NICHT BEWORBEN</Badge>}
      {extra && <Badge tone={status === "Absage erhalten" ? "red" : "amber"}>{extra}</Badge>}
    </span>
  );
}

export const fitLabel = (n: number) =>
  n >= 90 ? "Excellent Fit" : n >= 80 ? "Very Strong Fit" : n >= 70 ? "Good Fit" : n >= 60 ? "Possible Fit" : n >= 50 ? "Weak Fit" : "Low Priority";

export function Score({ value, label, size = 44 }: { value: number; label?: string; size?: number }) {
  const color = value >= 70 ? "#0f7a55" : value >= 50 ? "#2d55d9" : "#98a2b3";
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="num grid shrink-0 place-items-center rounded-full" style={{ width: size, height: size, background: `conic-gradient(${color} ${value * 3.6}deg, #ecece6 0)` }}>
        <span className="grid place-items-center rounded-full bg-white font-semibold text-ink" style={{ width: size - 8, height: size - 8, fontSize: size / 3.2 }}>{value}</span>
      </span>
      {label && <span className="text-xs text-muted" dir="ltr">{label}</span>}
    </span>
  );
}

export function Stat({ label, value, hint, href }: { label: string; value: ReactNode; hint?: string; href?: string }) {
  const body = (
    <>
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="num mt-1.5 text-2xl font-semibold text-ink">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </>
  );
  return href ? <Link href={href} className="panel block px-5 py-4 transition hover:border-accent/50">{body}</Link> : <div className="panel px-5 py-4">{body}</div>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="px-6 py-12 text-center">
      <p className="font-medium text-ink">{title}</p>
      {children && <div className="mt-1.5 text-sm text-muted">{children}</div>}
    </div>
  );
}

export const Missing = ({ text = "ما معروفش" }: { text?: string }) => <span className="text-sm text-warn/90">{text}</span>;
export const De = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <span dir="ltr" lang="de" className={`inline-block max-w-full break-words ${className}`}>{children}</span>
);
export const fmt = (n: number) => new Intl.NumberFormat("de-DE").format(n);
export const day = (d: Date | string | null | undefined) => (d ? new Date(d).toLocaleDateString("de-DE") : "—");

export function Pager({ page, pages, params, base }: { page: number; pages: number; params: Record<string, string | undefined>; base: string }) {
  if (pages <= 1) return null;
  const url = (p: number) => base + "?" + new URLSearchParams(Object.entries({ ...params, page: String(p) }).filter(([, v]) => v) as [string, string][]);
  return (
    <div className="flex items-center justify-between px-5 py-3 text-sm">
      {page > 1 ? <Link className="btn" href={url(page - 1)}>السابق</Link> : <span />}
      <span className="num text-muted">صفحة {page} من {pages}</span>
      {page < pages ? <Link className="btn" href={url(page + 1)}>التالي</Link> : <span />}
    </div>
  );
}
