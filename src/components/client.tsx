"use client";
import { useState, useTransition, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Check, Copy, Loader2 } from "lucide-react";

export function CopyButton({ text, label = "نسخ", className = "" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  const [, start] = useTransition();
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    start(() => setDone(true));
    setTimeout(() => setDone(false), 1600);
  }
  return (
    <button type="button" onClick={copy} className={`btn !px-2.5 !py-1 !text-xs shrink-0 ${className}`}>
      {done ? <Check size={13} className="text-ok" /> : <Copy size={13} />}
      {done ? "تنسخ" : label}
    </button>
  );
}

export function Submit({ children, className = "btn btn-primary", pendingText = "كيخدم…" }: { children: ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending}>
      {pending ? <><Loader2 size={15} className="animate-spin" />{pendingText}</> : children}
    </button>
  );
}

export function Logo({ src, name, size = 36 }: { src: string | null; name: string; size?: number }) {
  const [bad, setBad] = useState(false);
  const initials = name.replace(/[^A-Za-zÄÖÜäöü ]/g, "").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <span style={{ width: size, height: size }} className="grid shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-white text-xs font-semibold text-muted" dir="ltr">
      {src && !bad ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={`Logo ${name}`} loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} className="max-h-full max-w-full object-contain p-1" />
      ) : (
        initials || "?"
      )}
    </span>
  );
}
