import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { companies, sourceChecks } from "@/db/schema";
import { GermanyPreview } from "@/components/germany-preview";
import { De, PageHeader, Panel, Stat, day, fmt } from "@/components/ui";
import { STATE_LIST } from "@/lib/constants";
import { stateCoverage } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function Coverage() {
  const [cov, cityRows, failed, totals] = await Promise.all([
    stateCoverage(),
    db.execute(sql`select bundesland s, city, count(*)::int n from companies where city is not null and kind<>'agency' group by 1,2 order by n desc`),
    db.select({ url: sourceChecks.url, note: sourceChecks.note, at: sourceChecks.checkedAt, id: companies.id, name: companies.name })
      .from(sourceChecks).leftJoin(companies, eq(companies.id, sourceChecks.companyId)).orderBy(desc(sourceChecks.checkedAt)).limit(40),
    db.execute(sql`select
      (select count(*)::int from listings) + (select coalesce(sum(jsonb_array_length(coalesce(web->'pages','[]'::jsonb))),0)::int from companies) + (select count(*)::int from pdfs) sources,
      (select count(*)::int from source_checks) failed,
      (select coalesce(sum(merged),0)::int from research_logs) merged,
      (select count(*)::int from companies where email is null and classification<>'potential' and kind<>'agency') needs`),
  ]);
  const t = totals.rows[0] as { sources: number; failed: number; merged: number; needs: number };
  const cities = Map.groupBy(cityRows.rows as { s: string; city: string; n: number }[], (r) => r.s);
  const missing = STATE_LIST.filter((s) => !cov.some((c) => c.state === s));
  return (
    <>
      <PageHeader title="تغطية البحث" sub="أرقام حقيقية من قاعدة البيانات. 100% ما كتعنيش أننا لقينا كل الشركات فألمانيا." />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="ولايات فيها نتائج" value={`${cov.length}/16`} hint={missing.length ? "ناقصين: " + missing.join(", ") : "كاملين"} />
        <Stat label="مصادر تفحصات" value={fmt(t.sources)} />
        <Stat label="مصادر فشلات" value={fmt(t.failed)} />
        <Stat label="أسماء مكررة تدمجات" value={fmt(t.merged)} hint="مجموع كل الدفعات" />
        <Stat label="خاصهم بحث أكثر" value={fmt(t.needs)} hint="مكوّنين/قريبين بلا إيميل" />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <Panel pad={false}>
          <div className="overflow-x-auto">
            <table className="tbl min-w-[780px]">
              <thead><tr><th>Bundesland</th><th>شركات</th><th>مدن</th><th>Exact</th><th>محلولة</th><th>إيميلات</th><th>فحص المواقع</th><th>باقين</th><th>آخر بحث</th></tr></thead>
              <tbody>
                {cov.map((s) => (
                  <tr key={s.state}>
                    <td>
                      <Link href={`/companies?state=${encodeURIComponent(s.state)}`} className="link"><De>{s.state}</De></Link>
                      <details className="text-xs text-muted">
                        <summary className="cursor-pointer">المدن</summary>
                        <p className="max-h-32 w-56 overflow-y-auto" dir="ltr">{cities.get(s.state)?.map((c) => `${c.city} (${c.n})`).join(", ")}</p>
                      </details>
                    </td>
                    <td className="num">{s.total}</td><td className="num">{s.cities}</td><td className="num">{s.exact}</td><td className="num">{s.open}</td><td className="num">{s.emails}</td>
                    <td className="w-36">
                      <div className="h-1.5 rounded-full bg-paper"><div className="h-full rounded-full bg-accent" style={{ width: `${(s.crawled / s.total) * 100}%` }} /></div>
                      <span className="num text-[11px] text-muted">{Math.round((s.crawled / s.total) * 100)}% · {s.verified} ناجح</span>
                    </td>
                    <td className="num">{s.pending}</td>
                    <td className="num text-xs">{day(s.last)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="التوزيع" className="self-start"><GermanyPreview data={cov} /></Panel>
      </div>
      <Panel title="آخر المصادر اللي فشلات" pad={false} className="mt-5">
        <ul className="max-h-96 divide-y divide-line/70 overflow-y-auto">
          {failed.map((f) => (
            <li key={f.url} className="flex flex-wrap justify-between gap-2 px-5 py-2.5 text-xs">
              <Link href={`/companies/${f.id}`} className="link" dir="auto">{f.name}</Link>
              <De className="break-all text-muted">{f.url}</De>
              <De className="text-warn">{f.note} · {day(f.at)}</De>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
