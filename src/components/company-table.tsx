import Link from "next/link";
import type { CompanyRow } from "@/lib/queries";
import { CLASSIFICATIONS, PRIORITIES, SECTORS, STATE_LIST } from "@/lib/constants";
import { ORDERS, type Filters } from "@/lib/queries";
import { CopyButton, Logo } from "./client";
import { AppliedBadge, ClassBadge, De, Empty, PriorityBadge, Score } from "./ui";

export function FilterBar({ f, action }: { f: Filters; action: string }) {
  const Sel = ({ name, label, options }: { name: string; label: string; options: [string, string][] }) => (
    <label className="min-w-0">
      <span className="label">{label}</span>
      <select name={name} defaultValue={f[name] ?? ""} className="field">
        <option value="">{name === "sort" ? "Fit Score" : "الكل"}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
  return (
    <form action={action} className="panel mb-4 grid grid-cols-2 items-end gap-3 p-4 md:grid-cols-4 xl:grid-cols-6">
      <label className="col-span-2">
        <span className="label">بحث</span>
        <input name="q" defaultValue={f.q} className="field" placeholder="اسم، مدينة، PLZ، منتوج، إيميل…" />
      </label>
      <Sel name="state" label="Bundesland" options={STATE_LIST.map((s) => [s, s])} />
      <label>
        <span className="label">المدينة</span>
        <input name="city" defaultValue={f.city} className="field" dir="ltr" />
      </label>
      <Sel name="industry" label="القطاع" options={SECTORS.map(([s]) => [s, s])} />
      <Sel name="class" label="المهنة / الدليل" options={[["exact", "كل المكوّنين فنفس التخصص"], ...Object.entries(CLASSIFICATIONS).filter(([k]) => k !== "not_relevant").map(([k, v]) => [k, v.label] as [string, string])]} />
      <Sel name="year" label="العام" options={[["2027", "2027"], ["2028", "2028"]]} />
      <Sel name="vacancy" label="بلاصة مفتوحة" options={[["yes", "كاينة"], ["no", "ما كايناش"]]} />
      <Sel name="priority" label="الأولوية" options={Object.keys(PRIORITIES).map((k) => [k, "Priority " + k])} />
      <Sel name="email" label="الإيميل" options={[["yes", "عندها إيميل"], ["specific", "إيميل ترشيح / HR"]]} />
      <Sel name="applied" label="واش قدمت؟" options={[["yes", "قدمت"], ["no", "ما قدمتش"]]} />
      <Sel name="sort" label="الترتيب" options={Object.entries(ORDERS).filter(([k]) => k !== "fit").map(([k, v]) => [k, v[0]])} />
      <div className="col-span-2 flex gap-2">
        <button className="btn btn-primary flex-1">طبق الفلاتر</button>
        <Link href={action} className="btn">مسح</Link>
      </div>
    </form>
  );
}

export function CompanyTable({ rows, selectable = false, rankFrom }: { rows: CompanyRow[]; selectable?: boolean; rankFrom?: number }) {
  if (!rows.length) return <Empty title="ما لقينا حتى شركة بهاد الفلاتر">بدل البحث ولا مسح الفلاتر.</Empty>;
  return (
    <div className="overflow-x-auto">
      <table className="tbl min-w-[760px] [&_td]:!px-2 [&_th]:!px-2">
        <thead>
          <tr>
            <th>Company Name</th>
            <th>Application Email</th>
            <th>المدينة</th>
            <th>الدليل</th>
            <th>Fit / Evidence</th>
            <th>واش قدمت؟</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id}>
              <td>
                <div className="flex items-center gap-3">
                  {selectable && <input type="checkbox" name="id" value={r.id} aria-label={`ختار ${r.name}`} className="h-4 w-4 accent-[#2d55d9]" />}
                  {rankFrom !== undefined && <span className="num w-7 text-xs text-muted">{rankFrom + i}</span>}
                  <Logo src={r.logoUrl} name={r.name} />
                  <div className="min-w-0 max-w-[170px]">
                    <Link href={`/companies/${r.id}`} className="block truncate font-semibold text-ink hover:text-accent" dir="auto">{r.name}</Link>
                    <span className="block truncate text-xs text-muted">{r.kind === "school" ? "Bildungsträger / مدرسة" : (r.industry ?? "القطاع ما معروفش")}</span>
                  </div>
                </div>
              </td>
              <td className="max-w-[200px]">
                {r.email ? (
                  <div className="flex items-center gap-2" dir="ltr">
                    <div className="min-w-0">
                      <a href={`mailto:${r.email}`} className="link block truncate">{r.email}</a>
                      <span className="block truncate text-[11px] text-muted">{r.emailCategory}</span>
                    </div>
                    <CopyButton text={r.email} label="" />
                  </div>
                ) : r.portalUrl ? (
                  <a href={r.portalUrl} target="_blank" rel="noreferrer" className="link text-xs">Online-Portal ↗</a>
                ) : (
                  <De className="text-[11px] leading-4 text-muted">Keine öffentlich bestätigte Bewerbungs-E-Mail gefunden.</De>
                )}
              </td>
              <td><De>{r.city ?? "—"}</De><span className="block text-xs text-muted" dir="ltr">{r.bundesland}</span></td>
              <td>
                <div className="flex flex-col items-start gap-1">
                  <ClassBadge value={r.classification} />
                  <PriorityBadge p={r.priority} />
                </div>
              </td>
              <td><Score value={r.fitScore} size={38} /><span className="num mt-0.5 block text-[11px] text-muted" title="Evidence Confidence">E {r.confidence}</span></td>
              <td><AppliedBadge status={r.status} sent={r.sent} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
