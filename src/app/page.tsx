import Link from "next/link";
import { desc, eq, ne, and, isNotNull, or } from "drizzle-orm";
import { db } from "@/db";
import { applications, companies, listings, researchLogs } from "@/db/schema";
import { counts, listCompanies, stateCoverage } from "@/lib/queries";
import { Logo } from "@/components/client";
import { GermanyPreview } from "@/components/germany-preview";
import { AppliedBadge, De, Empty, Panel, Score, Stat, day, fmt } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [c, cov, top, recent, verified, vacancies, activity, logs] = await Promise.all([
    counts(),
    stateCoverage(),
    listCompanies({ priority: "A", applied: "no" }, 6),
    listCompanies({ sort: "new", class: "exact" }, 5),
    db.select({ id: companies.id, name: companies.name, logo: companies.logoUrl, city: companies.city, at: companies.websiteCheckedAt })
      .from(companies).where(eq(companies.websiteStatus, "ok")).orderBy(desc(companies.websiteCheckedAt)).limit(5),
    db.select({ refnr: listings.refnr, id: listings.companyId, firm: listings.firm, city: listings.city, start: listings.startDate, pub: listings.publishedAt })
      .from(listings).where(and(eq(listings.category, "exact"), isNotNull(listings.publishedAt))).orderBy(desc(listings.publishedAt)).limit(6),
    db.select({ id: applications.companyId, name: companies.name, status: applications.status, sent: applications.confirmedSent, follow: applications.followUpAt, updated: applications.updatedAt })
      .from(applications).innerJoin(companies, eq(companies.id, applications.companyId))
      .where(or(ne(applications.status, "Nicht beworben"), isNotNull(applications.followUpAt))).orderBy(desc(applications.updatedAt)).limit(30),
    db.select().from(researchLogs).orderBy(desc(researchLogs.id)).limit(4),
  ]);
  const follow = activity.filter((a) => a.follow).sort((a, b) => a.follow!.localeCompare(b.follow!)).slice(0, 5);

  const Item = ({ id, name, sub, logo, end }: { id: string; name: string; sub: string; logo?: string | null; end?: React.ReactNode }) => (
    <li>
      <Link href={`/companies/${id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-paper">
        {logo !== undefined && <Logo src={logo} name={name} size={34} />}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-ink" dir="auto">{name}</span>
          <span className="block truncate text-xs text-muted" dir="auto">{sub}</span>
        </span>
        {end}
      </Link>
    </li>
  );

  return (
    <>
      <div className="relative mb-6 overflow-hidden rounded-3xl bg-ink">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/cad.jpg" alt="صورة رمزية: محطة CAD" className="absolute inset-0 h-full w-full object-cover opacity-45" />
        <div className="relative bg-gradient-to-l from-ink via-ink/75 to-transparent px-6 py-10 lg:px-10 lg:py-12">
          <p className="text-sm text-white/65">سلام عماد 👋</p>
          <h1 className="mt-2 max-w-xl text-3xl font-semibold !text-white">{fmt(c.y2027)} شركة محلولة عندها بلاصة فنفس تخصصك لـ 2027</h1>
          <p className="mt-2 max-w-xl text-sm text-white/70">من أصل {fmt(c.total)} شركة حقيقية فقاعدة البيانات. آخر تأكد: {day(c.last)}. صور رمزية.</p>
          <form action="/companies" className="mt-5 flex max-w-lg gap-2">
            <input name="q" className="field !border-white/20 !bg-white" placeholder="قلب على شركة ولا مدينة…" />
            <button className="btn !border-accent !bg-accent !text-white">قلب</button>
          </form>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        <Stat label="الشركات المكتاشفة" value={fmt(c.total)} hint={`${fmt(c.verified_sites)} موقع رسمي تأكدنا منو`} href="/companies" />
        <Stat label="مكوّنين مؤكدين فنفس التخصص" value={fmt(c.exact)} href="/companies?class=exact" />
        <Stat label="فرص 2027" value={fmt(c.y2027)} href="/companies?year=2027" />
        <Stat label="فرص 2028" value={fmt(c.y2028)} href="/companies?year=2028" />
        <Stat label="بلا بلاصة حالية (Exact Provider)" value={fmt(c.novacancy)} href="/companies?class=exact_provider" />
        <Stat label="إيميلات مؤكدة من المصدر" value={fmt(c.emails)} hint={`${fmt(c.specific)} ديال الترشيح / HR`} href="/emails" />
        <Stat label="شركات عندها مسؤول بالسمية" value={fmt(c.contacts)} />
        <Stat label="Priority A" value={fmt(c.prio_a)} href="/ranking?priority=A" />
        <Stat label="ترشيحات تصيفطات" value={fmt(c.sent)} href="/applications" />
        <Stat label="كنتسناو الجواب" value={fmt(c.waiting)} href="/applications" />
        <Stat label="متابعات جاية" value={follow.length} href="/applications" />
        <Stat label="البحث فالمواقع" value={`${Math.round((c.crawled / Math.max(1, c.total)) * 100)}%`} hint={`${fmt(c.crawled)} من ${fmt(c.total)}`} href="/coverage" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Panel className="lg:col-span-2" title="شركات الأولوية A (ما قدمتيش ليها)" action={<Link href="/ranking" className="link text-sm">الترتيب كامل</Link>} pad={false}>
          <ul className="divide-y divide-line/70">
            {top.rows.map((r) => <Item key={r.id} id={r.id} name={r.name} logo={r.logoUrl} sub={`${r.city ?? ""} · ${r.email ?? "Portal"}`} end={<Score value={r.fitScore} size={38} />} />)}
          </ul>
        </Panel>
        <Panel title="خريطة ألمانيا" action={<Link href="/map" className="link text-sm">حل الخريطة</Link>}>
          <GermanyPreview data={cov} />
          <p className="mt-2 text-center text-xs text-muted">اللون الغامق = مكوّنين مؤكدين أكثر</p>
        </Panel>

        <Panel title="إعلانات جديدة" pad={false}>
          <ul className="divide-y divide-line/70">
            {vacancies.map((v) => <Item key={v.refnr} id={v.id} name={v.firm} sub={`${v.city} · Start ${day(v.start)} · تنشر ${day(v.pub)}`} />)}
          </ul>
        </Panel>
        <Panel title="تكتاشفو مؤخرا" pad={false}>
          <ul className="divide-y divide-line/70">{recent.rows.map((r) => <Item key={r.id} id={r.id} name={r.name} logo={r.logoUrl} sub={`${r.city} · ${r.bundesland}`} />)}</ul>
        </Panel>
        <Panel title="تأكدنا منهم مؤخرا" pad={false}>
          <ul className="divide-y divide-line/70">{verified.map((r) => <Item key={r.id} id={r.id} name={r.name} logo={r.logo} sub={`${r.city} · ${day(r.at)}`} />)}</ul>
        </Panel>

        <Panel title="آخر نشاط فالترشيحات" pad={false}>
          {activity.length ? (
            <ul className="divide-y divide-line/70">{activity.slice(0, 5).map((a) => <Item key={a.id} id={a.id} name={a.name} sub={day(a.updated)} end={<AppliedBadge status={a.status} sent={a.sent} />} />)}</ul>
          ) : (
            <Empty title="مازال ما كاين حتى ترشيح">حل بروفيل شركة وسجل الحالة.</Empty>
          )}
          {follow.length > 0 && (
            <div className="border-t border-line px-5 py-3 text-sm">
              <p className="mb-1 font-medium text-warn">متابعات:</p>
              {follow.map((a) => <Link key={a.id} href={`/companies/${a.id}`} className="block link"><De>{day(a.follow)} — {a.name}</De></Link>)}
            </div>
          )}
        </Panel>
        <Panel title="تغطية الولايات" action={<Link href="/coverage" className="link text-sm">التفاصيل</Link>}>
          <ul className="space-y-2">
            {cov.slice(0, 8).map((s) => (
              <li key={s.state} className="text-xs">
                <div className="flex justify-between"><De>{s.state}</De><span className="num text-muted">{s.exact} / {s.total}</span></div>
                <div className="mt-1 h-1.5 rounded-full bg-paper"><div className="h-full rounded-full bg-accent" style={{ width: `${(s.total / Math.max(1, cov[0].total)) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="تقدم البحث" action={<Link href="/research" className="link text-sm">زيد بحث</Link>} pad={false}>
          <ul className="divide-y divide-line/70">
            {logs.map((l) => (
              <li key={l.id} className="px-5 py-3 text-sm">
                <De className="font-medium text-ink">{l.type}: {l.query}</De>
                <p className="num text-xs text-muted">{day(l.at)} · لقينا {l.found} · جداد {l.created} · تحدثو {l.updated}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
