import { desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { researchLogs } from "@/db/schema";
import { ResearchForms } from "@/components/research-forms";
import { De, PageHeader, Panel, Stat, fmt } from "@/components/ui";
import { counts } from "@/lib/queries";
import { EXACT_QUERIES, POTENTIAL_QUERIES } from "@/lib/research/harvest";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export default async function Research() {
  const [c, logs, extra] = await Promise.all([
    counts(),
    db.select().from(researchLogs).orderBy(desc(researchLogs.id)).limit(60),
    db.execute(sql`select (select count(*)::int from listings) listings, (select count(*)::int from pdfs) pdfs, (select count(*)::int from companies where website_checked_at is null and kind<>'agency') pending`),
  ]);
  const e = extra.rows[0] as { listings: number; pdfs: number; pending: number };
  return (
    <>
      <PageHeader image="/images/cnc.jpg" title="البحث العميق" sub="البحث كيخدم غير مين كتكليكي. ما كاين حتى بحث فالخلفية ولا جدولة أوتوماتيكية." />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="إعلانات مخزنة" value={fmt(e.listings)} />
        <Stat label="شركات تفحص موقعها" value={fmt(c.crawled)} hint={`${fmt(c.verified_sites)} تأكدنا منها`} />
        <Stat label="مازال ما تفحصوش" value={fmt(e.pending)} />
        <Stat label="PDF مفهرسة" value={fmt(e.pdfs)} />
      </div>
      <ResearchForms presets={[...EXACT_QUERIES, ...POTENTIAL_QUERIES]} />
      <Panel title="منهجية البحث" className="mt-5">
        <ul className="list-inside list-disc space-y-1 text-sm">
          <li>المصدر الأساسي: Jobsuche ديال Bundesagentur für Arbeit (المهنة الرسمية + تاريخ البداية + المكان).</li>
          <li>التحقق: الموقع الرسمي خاصو يذكر سمية الشركة، وإلا كنرفضوه.</li>
          <li>الإيميل: مقروي حرفيا من الإعلان ولا من دومين الشركة. بلا تخمين.</li>
          <li>ما فيهش دابا: بوابات خاصة (Azubiyo, Ausbildung.de)، دلائل IHK والجمعيات الصناعية. يعني التغطية ماشي كاملة.</li>
        </ul>
      </Panel>
      <Panel title="سجل البحث" pad={false} className="mt-5">
        <div className="overflow-x-auto">
          <table className="tbl min-w-[700px]">
            <thead><tr><th>التاريخ</th><th>النوع</th><th>البحث</th><th>نتائج</th><th>جداد</th><th>تحدثو</th><th>أسماء مكررة تدمجو</th><th>فشلو</th></tr></thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="num text-xs" dir="ltr">{l.at.toLocaleString("de-DE")}</td>
                  <td><De>{l.type}</De></td>
                  <td><De>{l.query}</De></td>
                  <td className="num">{l.found}</td><td className="num">{l.created}</td><td className="num">{l.updated}</td><td className="num">{l.merged}</td><td className="num">{l.failed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
