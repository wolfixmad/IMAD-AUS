import Link from "next/link";
import { CopyButton } from "@/components/client";
import { ClassBadge, De, Empty, PageHeader, Pager, Panel, fmt } from "@/components/ui";
import { listCompanies, type Filters } from "@/lib/queries";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { companies } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function Emails({ searchParams }: { searchParams: Promise<Filters> }) {
  const sp = await searchParams;
  const f: Filters = { ...sp, email: sp.email ?? "yes" };
  const { rows, total, page, pages } = await listCompanies(f, 40);
  const extra = rows.length ? await db.select({ id: companies.id, emails: companies.emails }).from(companies).where(inArray(companies.id, rows.map((r) => r.id))) : [];
  return (
    <>
      <PageHeader title="الإيميلات المؤكدة" sub="كل إيميل مقروي حرفيا من إعلان رسمي ولا من موقع الشركة. حتى إيميل ما تولد بالتخمين. «مؤكد» كتعني منشور فالمصدر، ماشي أننا صيفطنا ليه رسالة تجريبية." />
      <form className="panel mb-4 flex flex-wrap gap-2 p-4">
        <input name="q" defaultValue={sp.q} placeholder="قلب…" className="field !w-64" />
        <select name="email" defaultValue={f.email} className="field !w-56">
          <option value="yes">كل الإيميلات</option>
          <option value="specific">ترشيح / Ausbildung / HR فقط</option>
        </select>
        <select name="class" defaultValue={sp.class ?? ""} className="field !w-56">
          <option value="">كل الأدلة</option>
          <option value="exact">Exact Provider / Confirmed</option>
          <option value="related">Related</option>
          <option value="potential">Potential</option>
        </select>
        <button className="btn btn-primary">فلتر</button>
        <a className="btn ms-auto" href={`/api/export?type=emails&format=xlsx&${new URLSearchParams(Object.entries(f).filter(([k, v]) => v && k !== "page") as [string, string][])}`}>صدر Excel</a>
      </form>
      <Panel pad={false} title={<span className="num">{fmt(total)} شركة عندها إيميل</span>}>
        {!rows.length ? (
          <Empty title="ما كاين حتى إيميل بهاد الفلتر" />
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl min-w-[820px]">
              <thead><tr><th>Company Name</th><th>Application Email</th><th>النوع</th><th>المصدر</th><th>تاريخ التأكد</th><th>الدليل</th></tr></thead>
              <tbody>
                {rows.map((r) => {
                  const all = extra.find((e) => e.id === r.id)?.emails ?? [];
                  const main = all.find((e) => e.email === r.email);
                  return (
                    <tr key={r.id}>
                      <td><Link href={`/companies/${r.id}`} className="font-semibold text-ink hover:text-accent" dir="auto">{r.name}</Link><span className="block text-xs text-muted" dir="ltr">{r.city}</span></td>
                      <td>
                        <div className="flex items-center gap-2" dir="ltr"><a className="link" href={`mailto:${r.email}`}>{r.email}</a><CopyButton text={r.email!} label="" /></div>
                        {all.length > 1 && <span className="text-xs text-muted">+{all.length - 1} إيميلات أخرى فالبروفيل</span>}
                      </td>
                      <td><De className="text-xs">{r.emailCategory}</De><span className="block text-[11px] text-muted">{main?.forAusbildung ? "خاص بالـ Ausbildung" : "ماشي خاص بالـ Ausbildung"}</span></td>
                      <td>{r.emailSource && <a className="link text-xs" href={r.emailSource} target="_blank" rel="noreferrer" dir="ltr">{new URL(r.emailSource).hostname} ↗</a>}</td>
                      <td className="num text-xs text-muted">{main?.checkedAt}</td>
                      <td><ClassBadge value={r.classification} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={page} pages={pages} params={f} base="/emails" />
      </Panel>
    </>
  );
}
