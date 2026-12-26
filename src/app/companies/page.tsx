import { CompanyTable, FilterBar } from "@/components/company-table";
import { PageHeader, Pager, Panel, fmt } from "@/components/ui";
import { listCompanies, type Filters } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function Companies({ searchParams }: { searchParams: Promise<Filters> }) {
  const f = await searchParams;
  const { rows, total, page, pages } = await listCompanies(f);
  const qs = new URLSearchParams(Object.entries(f).filter(([k, v]) => v && k !== "page") as [string, string][]).toString();
  return (
    <>
      <PageHeader title="الشركات" sub="كل شركة مع مستوى الدليل ديالها. «Potential» يعني شركة صناعية حقيقية ولكن ما تأكدش أنها كتكوّن فتخصصك." />
      <FilterBar f={f} action="/companies" />
      <form action="/api/export" method="get">
        <input type="hidden" name="type" value="companies" />
        <Panel
          pad={false}
          title={<span className="num">{fmt(total)} نتيجة</span>}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <button className="btn !py-1 !text-xs" name="format" value="xlsx">صدر المختارين Excel</button>
              <a className="btn !py-1 !text-xs" href={`/api/export?type=companies&format=xlsx&${qs}`}>النتائج كاملين Excel</a>
              <a className="btn !py-1 !text-xs" href={`/api/export?type=companies&format=csv&${qs}`}>CSV</a>
              <a className="btn !py-1 !text-xs" href={`/api/export?type=companies&format=json&${qs}`}>JSON</a>
            </div>
          }
        >
          <CompanyTable rows={rows} selectable />
          <Pager page={page} pages={pages} params={f} base="/companies" />
        </Panel>
      </form>
    </>
  );
}
