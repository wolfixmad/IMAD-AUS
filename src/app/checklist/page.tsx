import { like } from "drizzle-orm";
import { db } from "@/db";
import { userState } from "@/db/schema";
import { addCheckItem, toggleCustom } from "@/lib/actions";
import { CheckRow } from "@/components/check-list";
import { Submit } from "@/components/client";
import { PageHeader, Panel } from "@/components/ui";

export const dynamic = "force-dynamic";

const ITEMS: [string, string, string][] = [
  ["a1", "تأكدت أن الإعلان باقي محلول", "حل المصدر الرسمي قبل ما تصيفط."],
  ["a2", "تأكدت من التخصص: Maschinen- und Anlagenkonstruktion", ""],
  ["a3", "بدلت النصوص الستة فالـ PDF", "وما بقا حتى [ ] فالرسالة."],
  ["a4", "التاريخ والـ Betreff صحاح", "Bewerbung um einen Ausbildungsplatz als Technischer Produktdesigner 2027"],
  ["a5", "Lebenslauf محدث", ""],
  ["a6", "الباك + كشف النقط + الترجمة", ""],
  ["a7", "شهادة الألمانية (إلا عندك)", "ما تكتبش مستوى ما وصلتيش ليه."],
  ["a8", "كلشي فـ PDF واحد وأقل من 5MB", ""],
  ["a9", "الإيميل مقروي حرفيا من المصدر", ""],
  ["a10", "سجلت الترشيح فالبروفيل", ""],
];

export default async function Checklist() {
  const state = await db.select().from(userState).where(like(userState.key, "check:%"));
  const map = new Map(state.map((s) => [s.key, s.value]));
  const custom = state.filter((s) => s.key.startsWith("check:custom-")).sort((a, b) => a.key.localeCompare(b.key));
  return (
    <>
      <PageHeader title="لائحة التحقق قبل ما تصيفط" sub="استعملها مع كل ترشيح." />
      <Panel pad={false} className="max-w-3xl">
        <div className="divide-y divide-line/70">
          {ITEMS.map(([k, t, n]) => <CheckRow key={k} id={"check:" + k} done={map.get("check:" + k) === true} title={t} note={n} />)}
          {custom.map((c) => {
            const v = c.value as { label: string; done: boolean };
            return (
              <form action={toggleCustom} key={c.key} className="flex items-center gap-3 px-5 py-3">
                <input type="hidden" name="key" value={c.key} />
                <input type="hidden" name="label" value={v.label} />
                <input type="hidden" name="done" value={v.done ? "0" : "1"} />
                <button aria-label="بدل" className={`grid h-5 w-5 cursor-pointer place-items-center rounded-md border text-xs ${v.done ? "border-ok bg-ok text-white" : "border-ink/25"}`}>{v.done ? "✓" : ""}</button>
                <span className={`text-sm ${v.done ? "text-muted line-through" : "text-ink"}`} dir="auto">{v.label}</span>
              </form>
            );
          })}
        </div>
        <form action={addCheckItem} className="flex gap-2 border-t border-line p-4">
          <input name="label" required className="field" placeholder="زيد نقطة خاصة بيك…" />
          <Submit className="btn">زيد</Submit>
        </form>
      </Panel>
    </>
  );
}
