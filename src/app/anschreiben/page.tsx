import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { companies } from "@/db/schema";
import { AnschreibenBlock } from "@/components/anschreiben";
import { Logo } from "@/components/client";
import { De, Empty, PageHeader, Panel, PriorityBadge } from "@/components/ui";
import { listCompanies, type Filters } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<Filters> }) {
  const sp = await searchParams;
  const { rows } = await listCompanies({ q: sp.q, class: sp.q ? undefined : "exact", sort: "priority" }, 40);
  const id = sp.id ?? rows[0]?.id;
  const [c] = id ? await db.select().from(companies).where(eq(companies.id, id)) : [];
  return (
    <>
      <PageHeader title="Anschreiben" sub="ختار شركة، وخد النصوص الستة اللي خاصك تبدل فالـ PDF ديالك. ما كنلمسوش الملف الأصلي." />
      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        <Panel pad={false} className="self-start">
          <form className="border-b border-line p-3"><input name="q" defaultValue={sp.q} className="field" placeholder="قلب على شركة…" /></form>
          <ul className="max-h-[320px] divide-y divide-line/70 overflow-y-auto lg:max-h-[640px]">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`/anschreiben?id=${r.id}${sp.q ? "&q=" + encodeURIComponent(sp.q) : ""}`} className={`flex items-center gap-2.5 px-3 py-2.5 ${r.id === id ? "bg-accent-soft" : "hover:bg-paper"}`}>
                  <Logo src={r.logoUrl} name={r.name} size={30} />
                  <span className="min-w-0"><span className="block truncate text-sm font-medium text-ink" dir="auto">{r.name}</span><span className="block text-xs text-muted" dir="ltr">{r.city}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        {c ? (
          <Panel title={<De>{c.name}</De>} action={<span className="flex items-center gap-2"><PriorityBadge p={c.priority} /><Link className="link text-sm" href={`/companies/${c.id}`}>البروفيل</Link></span>}>
            <AnschreibenBlock c={c} />
          </Panel>
        ) : (
          <Panel><Empty title="ما لقينا حتى شركة" /></Panel>
        )}
      </div>
    </>
  );
}
