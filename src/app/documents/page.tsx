import { desc } from "drizzle-orm";
import { db } from "@/db";
import { personalDocs } from "@/db/schema";
import { deleteDoc, uploadDoc } from "@/lib/actions";
import { Submit } from "@/components/client";
import { De, Empty, PageHeader, Panel, day } from "@/components/ui";

export const dynamic = "force-dynamic";

const CATS = ["Anschreiben (Vorlage)", "Lebenslauf", "Zeugnis / Baccalauréat", "Übersetzung", "Sprachzertifikat", "Portfolio", "Sonstiges"];

export default async function Documents() {
  const docs = await db
    .select({ id: personalDocs.id, name: personalDocs.name, category: personalDocs.category, size: personalDocs.size, sha: personalDocs.sha256, note: personalDocs.note, at: personalDocs.uploadedAt })
    .from(personalDocs).orderBy(desc(personalDocs.id));
  return (
    <>
      <PageHeader title="الوثائق ديالي" sub="غير للتنظيم. الملف كيتخزن ويرجع بالضبط كيف طلعتيه — الموقع ما كيبدل فيه والو." />
      <div className="mb-4 rounded-xl border border-warn/30 bg-warn-soft p-4 text-sm text-warn">
        الموقع بلا login: أي واحد عندو الرابط يقدر يشوف هاد الملفات. ما تشاركش الرابط، وإلا كان عمومي ما تطلعش وثائق حساسة.
      </div>
      <Panel title="طلع ملف (أقصى 8MB)" className="mb-5">
        <form action={uploadDoc} className="grid gap-3 md:grid-cols-[1fr_220px_1fr_auto] md:items-end">
          <label><span className="label">الملف</span><input type="file" name="file" required className="field" /></label>
          <label><span className="label">النوع</span><select name="category" className="field">{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label><span className="label">ملاحظة</span><input name="note" className="field" /></label>
          <Submit pendingText="كنطلع…">طلع</Submit>
        </form>
      </Panel>
      <Panel pad={false}>
        {docs.length ? (
          <ul className="divide-y divide-line">
            {docs.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink" dir="auto">{d.name}</p>
                  <p className="text-xs text-muted"><De>{d.category} · {Math.ceil(d.size / 1024)} KB · {day(d.at)} · SHA-256 {d.sha.slice(0, 16)}…</De></p>
                  {d.note && <p className="text-xs" dir="auto">{d.note}</p>}
                </div>
                <a href={`/api/docs/${d.id}`} className="btn">تحميل</a>
                <details>
                  <summary className="btn list-none text-bad">مسح</summary>
                  <form action={deleteDoc} className="mt-2"><input type="hidden" name="id" value={d.id} /><button className="btn !border-bad !text-bad">أكد المسح</button></form>
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="مازال ما طلعتي حتى وثيقة">طلع الـ PDF ديال Anschreiben و CV باش يبقاو منظمين.</Empty>
        )}
      </Panel>
    </>
  );
}
