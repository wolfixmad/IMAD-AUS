import Link from "next/link";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { companies, pdfs } from "@/db/schema";
import { Badge, De, Empty, PageHeader, Pager, Panel, day, fmt } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Pdfs({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; beruf?: string }> }) {
  const { q, page: p, beruf } = await searchParams;
  const page = Math.max(1, Number(p) || 1);
  const term = q ? `%${q.replace(/[%_\\]/g, "\\$&")}%` : null;
  const w = and(
    term ? sql`(${pdfs.title} ilike ${term} or ${pdfs.pages}::text ilike ${term} or ${pdfs.publisher} ilike ${term})` : undefined,
    beruf ? sql`${pdfs.extracted} ? 'Beruf'` : undefined,
  );
  const [rows, [{ n }]] = await Promise.all([
    db.select({ id: pdfs.id, title: pdfs.title, publisher: pdfs.publisher, url: pdfs.url, pageCount: pdfs.pageCount, status: pdfs.status, extracted: pdfs.extracted, at: pdfs.accessedAt, cid: companies.id, preview: sql<string>`left(${pdfs.pages}->>0, 220)` })
      .from(pdfs).leftJoin(companies, eq(companies.id, pdfs.companyId)).where(w)
      .orderBy(sql`(${pdfs.extracted} ? 'Beruf') desc`, desc(pdfs.id)).limit(24).offset((page - 1) * 24),
    db.select({ n: sql<number>`count(*)::int` }).from(pdfs).where(w),
  ]);
  return (
    <>
      <PageHeader title="مكتبة PDF ديال الشركات" sub="وثائق عمومية من المواقع الرسمية (إعلانات، بروشورات Ausbildung). ماشي الملف الشخصي ديالك." />
      <form className="panel mb-4 flex flex-wrap items-center gap-3 p-4">
        <input name="q" defaultValue={q} className="field !w-80 max-w-full" placeholder="قلب وسط النص ديال الوثائق…" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="beruf" value="1" defaultChecked={!!beruf} /> غير اللي فيها Produktdesigner</label>
        <button className="btn btn-primary">قلب</button>
        <span className="num ms-auto text-sm text-muted">{fmt(n)} وثيقة</span>
      </form>
      {rows.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((r) => (
            <article key={r.id} className="panel flex min-w-0 flex-col p-4">
              <div dir="ltr" lang="de" className="h-24 overflow-hidden rounded-lg border border-line bg-paper p-3 text-[10px] leading-4 text-muted">{r.preview || "Scan – kein Textlayer"}</div>
              <Link href={`/pdfs/${r.id}`} className="mt-3 line-clamp-2 font-semibold text-ink hover:text-accent" dir="auto">{r.title}</Link>
              <p className="mt-1 truncate text-xs text-muted"><De>{r.publisher}</De></p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge>{r.pageCount} صفحة</Badge>
                {r.extracted.Beruf && <Badge tone="blue">Produktdesigner</Badge>}
                {r.status.startsWith("Scan") && <Badge tone="amber">OCR</Badge>}
              </div>
              <div className="mt-auto flex justify-between pt-3 text-xs text-muted"><span>{day(r.at)}</span><a className="link" href={r.url} target="_blank" rel="noreferrer">المصدر ↗</a></div>
            </article>
          ))}
        </div>
      ) : (
        <Panel><Empty title="ما كاين حتى وثيقة">زيد دفعة ديال البحث فالمواقع من «البحث العميق».</Empty></Panel>
      )}
      <Pager page={page} pages={Math.ceil(n / 24)} params={{ q, beruf }} base="/pdfs" />
    </>
  );
}
