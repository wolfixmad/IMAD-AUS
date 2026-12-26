import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { applications, companies } from "@/db/schema";
import { AppliedBadge, De, Empty, PageHeader, Panel, Stat, day } from "@/components/ui";
import { STATUSES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function Applications({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const all = await db
    .select({ a: applications, name: companies.name, city: companies.city })
    .from(applications)
    .innerJoin(companies, eq(companies.id, applications.companyId))
    .orderBy(desc(applications.updatedAt));
  const rows = status ? all.filter((r) => r.a.status === status) : all;
  const today = new Date().toISOString().slice(0, 10);
  const due = all.filter((r) => r.a.followUpAt && r.a.followUpAt <= today);
  return (
    <>
      <PageHeader
        title="الترشيحات ديالي"
        sub="الأخضر كيبان غير مين كتأكد بيدك أنك صيفطتي."
        actions={<div className="flex gap-2"><a className="btn" href="/api/export?type=applications&format=xlsx">صدر Excel</a><a className="btn" href="/api/export?type=applications&format=csv">CSV</a></div>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="تصيفطو" value={all.filter((r) => r.a.confirmedSent).length} />
        <Stat label="كنتسناو" value={all.filter((r) => ["Beworben", "Warte auf Antwort"].includes(r.a.status)).length} />
        <Stat label="مقابلات" value={all.filter((r) => r.a.status === "Vorstellungsgespräch").length} />
        <Stat label="متابعات حان وقتها" value={due.length} />
      </div>
      {due.length > 0 && (
        <div className="mb-4 rounded-xl border border-warn/30 bg-warn-soft p-4 text-sm text-warn">
          خاصك تتابع: {due.map((r) => <Link key={r.a.companyId} className="me-3 underline" href={`/companies/${r.a.companyId}#tracker`}><De>{r.name} ({day(r.a.followUpAt)})</De></Link>)}
        </div>
      )}
      <form className="mb-4 flex gap-2">
        <select name="status" defaultValue={status ?? ""} className="field !w-72">
          <option value="">كل الحالات</option>
          {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{k} — {v}</option>)}
        </select>
        <button className="btn">فلتر</button>
      </form>
      <Panel pad={false}>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="tbl min-w-[800px]">
              <thead><tr><th>Company</th><th>الحالة</th><th>تاريخ التقديم</th><th>الإيميل</th><th>المتابعة</th><th>المقابلة</th><th>ملاحظات</th></tr></thead>
              <tbody>
                {rows.map(({ a, name, city }) => (
                  <tr key={a.companyId}>
                    <td><Link href={`/companies/${a.companyId}#tracker`} className="font-semibold text-ink hover:text-accent" dir="auto">{name}</Link><span className="block text-xs text-muted" dir="ltr">{city}</span></td>
                    <td><AppliedBadge status={a.status} sent={a.confirmedSent} /></td>
                    <td className="num">{day(a.appliedAt)}</td>
                    <td dir="ltr" className="text-xs">{a.email ?? "—"}</td>
                    <td className="num">{day(a.followUpAt)}</td>
                    <td className="num">{day(a.interviewAt)}</td>
                    <td className="max-w-[220px] truncate text-xs" dir="auto">{a.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="ما كاين حتى ترشيح هنا">حل <Link className="link" href="/ranking">ترتيب الشركات</Link> وبدا بالأولوية A.</Empty>
        )}
      </Panel>
    </>
  );
}
