import Link from "next/link";
import { CompanyTable } from "@/components/company-table";
import { PageHeader, Pager, Panel } from "@/components/ui";
import { listCompanies, type Filters } from "@/lib/queries";
import { PRIORITIES, STATE_LIST } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function Ranking({ searchParams }: { searchParams: Promise<Filters> }) {
  const sp = await searchParams;
  const f: Filters = { ...sp, priority: sp.priority ?? "A", sort: "fit" };
  const { rows, page, pages, total } = await listCompanies(f);
  return (
    <>
      <PageHeader image="/images/blueprint.jpg" title="ترتيب الشركات" sub="الترتيب كيتحسب من جديد كل مرة كيبان دليل جديد. ما هواش احتمال القبول — غير مدى المناسبة وقوة الدليل." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {Object.entries(PRIORITIES).map(([k, v]) => (
          <Link key={k} href={`/ranking?priority=${k}${sp.state ? "&state=" + encodeURIComponent(sp.state) : ""}`} className={`btn ${f.priority === k ? "btn-primary" : ""}`}>{v}</Link>
        ))}
        <form action="/ranking" className="ms-auto flex gap-2">
          <input type="hidden" name="priority" value={f.priority} />
          <select name="state" defaultValue={sp.state ?? ""} className="field">
            <option value="">كل الولايات</option>
            {STATE_LIST.map((s) => <option key={s}>{s}</option>)}
          </select>
          <button className="btn">فلتر</button>
        </form>
      </div>
      <Panel pad={false} title={<span className="num">{total} شركة</span>}>
        <CompanyTable rows={rows} rankFrom={(page - 1) * 30 + 1} />
        <Pager page={page} pages={pages} params={{ priority: f.priority, state: sp.state }} base="/ranking" />
      </Panel>
      <Panel title="كيفاش كنحسبو؟" className="mt-5">
        <ul className="list-inside list-disc space-y-1 text-sm">
          <li>A: بلاصة 2027/2028 مؤكدة + Fit ≥ 66 + إيميل مؤكد + بلا شرط B2.</li>
          <li>B: بلاصة مؤكدة وFit ≥ 52 وطريقة تقديم، ولا مكوّن فنفس التخصص وFit ≥ 55.</li>
          <li>C: عندها دليل على التخصص ولكن ناقصها معلومات.</li>
          <li>D: شركات محتملة أو قريبة، ولا مدارس/وكالات.</li>
          <li>المعلومة اللي ما معروفاش كتعطي 0 نقطة — ما كنخمنوش.</li>
        </ul>
      </Panel>
    </>
  );
}
