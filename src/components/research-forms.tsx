"use client";
import { useActionState } from "react";
import { runCrawl, runSearch, type RunState } from "@/lib/actions";
import { STATE_LIST } from "@/lib/constants";
import { Submit } from "./client";

const Msg = ({ s }: { s: RunState }) => (s ? <p role="status" className="mt-3 rounded-lg bg-accent-soft px-3 py-2 text-sm text-ink">{s.message}</p> : null);

export function ResearchForms({ presets }: { presets: string[] }) {
  const [a, search] = useActionState(runSearch, null);
  const [b, crawl] = useActionState(runCrawl, null);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <form action={search} className="panel p-5">
        <h2 className="font-semibold">1. اكتشاف — Bundesagentur für Arbeit</h2>
        <p className="mt-1 mb-3 text-sm text-muted">كيجيب إعلانات Ausbildung الحقيقية (حتى 500 فالمرة)، كيزيد الجداد وكيحدث القدام بلا تكرار.</p>
        <label className="label" htmlFor="query">كلمة البحث بالألمانية</label>
        <input id="query" name="query" list="presets" className="field" dir="ltr" defaultValue="Technischer Produktdesigner 2028" />
        <datalist id="presets">{presets.map((p) => <option key={p} value={p} />)}</datalist>
        <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" name="potential" /> حتى الشركات الصناعية المحتملة</label>
        <div className="mt-4"><Submit pendingText="كنبحث… (دقيقة تقريبا)">بدا البحث</Submit></div>
        <Msg s={a} />
      </form>
      <form action={crawl} className="panel p-5">
        <h2 className="font-semibold">2. بحث عميق — المواقع الرسمية</h2>
        <p className="mt-1 mb-3 text-sm text-muted">دفعة ديال 15 شركة ما تفحصاتش: الموقع، Karriere، Impressum، الإيميلات، الشعار، PDF.</p>
        <label className="label" htmlFor="state">Bundesland</label>
        <select id="state" name="state" className="field"><option value="">ألمانيا كاملة</option>{STATE_LIST.map((s) => <option key={s}>{s}</option>)}</select>
        <div className="mt-4"><Submit pendingText="كنفحص المواقع… (1–2 دقايق)">فحص الدفعة الجاية</Submit></div>
        <Msg s={b} />
      </form>
    </div>
  );
}
