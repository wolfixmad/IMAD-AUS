import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pdfs } from "@/db/schema";
import { PdfViewer } from "@/components/pdf-viewer";
import { De, PageHeader, Panel, day } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [p] = Number.isInteger(id) ? await db.select().from(pdfs).where(eq(pdfs.id, id)) : [];
  if (!p) notFound();
  return (
    <>
      <PageHeader
        title={p.title}
        sub={<De>{p.publisher} · {p.status} · Zugriff {day(p.accessedAt)}</De>}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link className="btn" href={`/companies/${p.companyId}`}>الشركة</Link>
            <a className="btn" href={p.url} target="_blank" rel="noreferrer">المصدر ↗</a>
            <a className="btn btn-primary" href={`/api/pdf/${p.id}?download`}>تحميل</a>
          </div>
        }
      />
      <Panel title="معلومات مستخرجة أوتوماتيكيا (تأكد منها فالوثيقة)" className="mb-4">
        {Object.keys(p.extracted).length ? (
          <dl className="grid gap-x-8 md:grid-cols-2">
            {Object.entries(p.extracted).map(([k, v]) => (
              <div key={k} className="flex gap-3 border-b border-line/60 py-2 text-sm">
                <dt className="w-32 shrink-0 text-muted" dir="ltr">{k}</dt>
                <dd className="min-w-0"><De>{Array.isArray(v) ? v.join(", ") : v}</De></dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-sm text-muted">ما خرج والو منظم من هاد الوثيقة.</p>
        )}
      </Panel>
      <PdfViewer id={p.id} pages={p.pages} />
    </>
  );
}
