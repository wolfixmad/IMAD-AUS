import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { applications, communications, companies, companyChanges, listings, pdfs } from "@/db/schema";
import { addCommunication, researchCompany, saveApplication } from "@/lib/actions";
import { STATUSES } from "@/lib/constants";
import type { ScoreRow } from "@/lib/types";
import { AnschreibenBlock } from "@/components/anschreiben";
import { CopyButton, Logo, Submit } from "@/components/client";
import { AppliedBadge, Badge, ClassBadge, De, Missing, Panel, PriorityBadge, Score, day, fitLabel } from "@/components/ui";

export const dynamic = "force-dynamic";
export const maxDuration = 90;

function Row({ k, v, copy }: { k: string; v: React.ReactNode; copy?: string | null }) {
  return (
    <div className="grid grid-cols-[minmax(120px,36%)_1fr] gap-3 border-b border-line/60 py-2.5 text-sm last:border-0">
      <dt className="text-muted" dir="auto">{k}</dt>
      <dd className="flex min-w-0 items-start justify-between gap-2 text-ink">
        <span className="min-w-0 break-words">{v || <Missing />}</span>
        {copy && <CopyButton text={copy} label="" />}
      </dd>
    </div>
  );
}
const Ext = ({ u }: { u: string | null }) => (u ? <a href={u} target="_blank" rel="noreferrer" className="link break-all" dir="ltr">{u.replace(/^https?:\/\//, "").slice(0, 70)} ↗</a> : null);
const G = (v: string | null) => (v ? <De>{v}</De> : null);

function Breakdown({ rows }: { rows: ScoreRow[] }) {
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.factor}>
          <div className="flex justify-between gap-2 text-xs">
            <De className="font-medium text-ink">{r.factor}</De>
            <span className="num shrink-0 text-muted">{r.points === null ? "غير معروف · 0" : r.points}/{r.max}</span>
          </div>
          <div className={`mt-1 h-1.5 rounded-full ${r.points === null ? "border border-dashed border-warn/50" : "bg-paper"}`}>
            <div className="h-full rounded-full bg-accent" style={{ width: `${((r.points ?? 0) / r.max) * 100}%` }} />
          </div>
          <p className="mt-0.5 text-xs text-muted">{r.reason}</p>
        </li>
      ))}
    </ul>
  );
}

export default async function Company({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [c] = await db.select().from(companies).where(eq(companies.id, id));
  if (!c) notFound();
  const [ls, [app], comms, docs, changes] = await Promise.all([
    db.select().from(listings).where(eq(listings.companyId, id)).orderBy(asc(listings.category), desc(listings.startDate)).limit(40),
    db.select().from(applications).where(eq(applications.companyId, id)),
    db.select().from(communications).where(eq(communications.companyId, id)).orderBy(desc(communications.date)),
    db.select({ id: pdfs.id, title: pdfs.title, url: pdfs.url, pageCount: pdfs.pageCount }).from(pdfs).where(eq(pdfs.companyId, id)),
    db.select().from(companyChanges).where(eq(companyChanges.companyId, id)).orderBy(desc(companyChanges.id)).limit(15),
  ]);
  const a = c.assessment!;
  const address = [c.street, [c.plz, c.city].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  const exactOcc = ls.find((l) => l.category === "exact");
  const Field = ({ label, name, type = "text", value }: { label: string; name: string; type?: string; value?: string | null }) => (
    <label><span className="label">{label}</span><input type={type} name={name} defaultValue={value ?? ""} className="field" dir="ltr" /></label>
  );

  return (
    <>
      <Link href="/companies" className="link text-sm">→ رجع للشركات</Link>
      <div className="panel mt-3 mb-5 p-5 lg:p-6">
        <div className="flex flex-wrap items-start gap-4">
          <Logo src={c.logoUrl} name={c.name} size={64} />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold" dir="auto">{c.name}</h1>
            <p className="text-sm text-muted"><De>{[c.industry, c.city, c.bundesland].filter(Boolean).join(" · ")}</De></p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <ClassBadge value={c.classification} />
              <PriorityBadge p={c.priority} />
              {c.kind === "school" && <Badge tone="amber">Bildungsträger / مدرسة — تأكد من طبيعة العقد</Badge>}
              <AppliedBadge status={app?.status} sent={app?.confirmedSent} />
            </div>
          </div>
          <div className="flex gap-6">
            <div className="text-center"><Score value={c.fitScore} size={64} /><p className="mt-1 text-xs text-muted">Application Fit<br /><De>{fitLabel(c.fitScore)}</De></p></div>
            <div className="text-center"><Score value={c.confidence} size={64} /><p className="mt-1 text-xs text-muted">Evidence<br />Confidence</p></div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          {c.email ? (
            <><a href={`mailto:${c.email}`} className="btn btn-primary" dir="ltr">{c.email}</a><CopyButton text={c.email} label="نسخ الإيميل" /></>
          ) : (
            <span className="rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn" dir="ltr">Keine öffentlich bestätigte Bewerbungs-E-Mail gefunden.</span>
          )}
          {c.portalUrl && <a href={c.portalUrl} target="_blank" rel="noreferrer" className="btn">بورطاي / الإعلان الأصلي ↗</a>}
          <a href="#anschreiben" className="btn">Anschreiben</a>
          <a href="#tracker" className="btn">واش قدمت لها؟</a>
          <form action={researchCompany} className="ms-auto">
            <input type="hidden" name="companyId" value={c.id} />
            <Submit className="btn" pendingText="كنفحصو الموقع…">{c.websiteCheckedAt ? "عاود فحص الموقع" : "فحص الموقع دابا"}</Submit>
          </form>
        </div>
        <p className="mt-2 text-xs text-muted">آخر مرة تأكدنا فيها: {day(c.lastChecked)} · فحص الموقع: {c.websiteStatus === "ok" ? "ناجح" : (c.websiteStatus ?? "مازال")}</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="معلومات الشركة">
          <dl>
            <Row k="Legal name" v={G(c.legalName)} />
            <Row k="Industry" v={G(c.sectors.join(", "))} />
            <Row k="Produktbereiche (أوتوماتيكي)" v={G(c.products.join(", "))} />
            <Row k="Description" v={c.description ? <De className="text-[13px] leading-6 text-graphite">{c.description}</De> : null} />
            <Row k="Website" v={<Ext u={c.website} />} />
            <Row k="Karriere" v={<Ext u={c.careerUrl} />} />
            <Row k="Ausbildung" v={<Ext u={c.ausbildungUrl} />} />
            <Row k="Adresse / مكان التكوين" v={G(address)} copy={address} />
            <Row k="Headquarters (Impressum)" v={G(c.headquarters)} />
            <Row k="الموقع فالخريطة" v={c.lat ? (c.geoPrecision === "address" ? "حسب العنوان" : "تقريبي (PLZ/المدينة)") : null} />
            <Row k="Telefon" v={G(c.phone)} copy={c.phone} />
            <Row k="Ansprechpartner" v={G(c.contactName)} copy={c.contactName} />
            <Row k="القسم" v={G(c.contactDepartment)} />
          </dl>
        </Panel>
        <Panel title="التكوين والتقديم">
          <dl>
            <Row k="Beruf" v={exactOcc ? <De>Technische/r Produktdesigner/in</De> : G(ls.find((l) => l.category === "related")?.occupation ?? null)} />
            <Row k="Fachrichtung" v={exactOcc ? <De>Maschinen- und Anlagenkonstruktion</De> : "ما تأكدش"} />
            <Row k="العام" v={[c.has2027 && "2027", c.has2028 && "2028"].filter(Boolean).join(" · ") || "ما كاينش إعلان"} />
            <Row k="Start" v={c.trainingStart ? day(c.trainingStart) : null} />
            <Row k="Bewerbungsfrist" v={G(c.deadline)} />
            <Row k="Dauer" v={G(c.duration)} />
            <Row k="Schulabschluss" v={G(c.schoolReq)} />
            <Row k="Deutsch" v={G(c.germanReq)} />
            <Row k="Englisch" v={G(c.englishReq)} />
            <Row k="International" v={G(c.internationalInfo)} />
            <Row k="Visa" v={G(c.visaInfo)} />
            <Row k="طريقة التقديم" v={c.applicationMethod} />
            <Row k="CAD" v={G(c.cad.join(", "))} />
            <Row k="Vergütung" v={G(c.salary)} />
            <Row k="Benefits" v={G(c.benefits.join(" · "))} />
          </dl>
        </Panel>

        <Panel title="تقييم المناسبة (Fit Score)"><Breakdown rows={c.fitBreakdown} /><p className="mt-3 text-xs text-muted">هادا ماشي احتمال القبول. ما عندنا حتى إحصائيات تسمح بحسابو.</p></Panel>
        <Panel title="قوة الدليل (Evidence Confidence)"><Breakdown rows={c.confidenceBreakdown} /></Panel>

        <Panel title="التقييم الخاص بيك" className="lg:col-span-2">
          <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
            {([["علاش هاد الشركة؟", a.why], ["شنو كيتوافق", a.matches], ["شنو ما كيتوافقش", a.gaps], ["شنو خاصك دير دابا", a.next]] as const).map(([t, l]) => (
              <div key={t}>
                <h3 className="mb-1 text-sm font-semibold">{t}</h3>
                {l.length ? <ul className="list-inside list-disc space-y-1 text-sm">{l.map((x) => <li key={x}>{x}</li>)}</ul> : <Missing text="ما كاين والو مؤكد" />}
              </div>
            ))}
          </div>
          <dl className="mt-4 border-t border-line pt-2">
            <Row k="واش A2 كافي؟" v={a.germanA2} />
            <Row k="B1 / B2؟" v={a.germanNeeded} />
            <Row k="الشهادة" v={a.certificate} />
            <Row k="ترشيحات من برا" v={a.international} />
            <Row k="التقديم عن بعد" v={a.remote} />
            <Row k="واش خاصك تنتقل قبل؟" v={a.relocation} />
            <Row k="المؤهلات" v={a.qualifications} />
            <Row k="المهارات المفضلة" v={G(a.preferred.join(", "))} />
            <Row k="معلومات ناقصة" v={G(a.missing.join(", ")) ?? "—"} />
          </dl>
          <p className="mt-2 text-xs text-muted">
            قاعدة الفيزا: عادة كتحتاج B1، ولا A2 مع تأكيد من الشركة أو كورس تحضيري — <a className="link" target="_blank" rel="noreferrer" href="https://www.make-it-in-germany.com/en/visa-residence/types/training">Make it in Germany ↗</a>. راجع السفارة قبل ما تقدم الفيزا.
          </p>
        </Panel>

        <Panel title={`الإيميلات (${c.emails.length})`} pad={false}>
          {c.emails.length ? (
            <ul className="divide-y divide-line/70">
              {c.emails.map((e) => (
                <li key={e.email} className="px-5 py-3 text-sm">
                  <div className="flex items-center justify-between gap-2" dir="ltr"><span className="break-all font-medium text-ink">{e.email}</span><CopyButton text={e.email} label="" /></div>
                  <p className="text-xs text-muted"><De>{e.category} · {e.forAusbildung ? "Ausbildung-spezifisch" : "allgemein"} · {e.purpose}</De></p>
                  <p className="text-xs text-muted">المصدر: <a className="link" href={e.source} target="_blank" rel="noreferrer"><De>{e.where.slice(0, 60)}</De></a> · {e.checkedAt}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-6 text-sm text-muted">ما لقينا حتى إيميل منشور.</p>
          )}
        </Panel>
        <Panel title="المصادر والإعلانات" pad={false}>
          <ul className="max-h-96 divide-y divide-line/70 overflow-y-auto">
            {ls.map((l) => (
              <li key={l.refnr} className="px-5 py-3 text-sm">
                <a href={l.url} target="_blank" rel="noreferrer" className="link" dir="auto">{l.title} ↗</a>
                <p className="text-xs text-muted"><De>{l.occupation} · {l.city} · Start {day(l.startDate)} · geprüft {day(l.checkedAt)}</De></p>
              </li>
            ))}
            {c.sources.filter((s) => s.type === "official").map((s) => (
              <li key={s.url} className="px-5 py-2.5 text-xs">رسمي: <Ext u={s.url} /></li>
            ))}
            {docs.map((d) => (
              <li key={d.id} className="px-5 py-2.5 text-sm">PDF: <Link className="link" href={`/pdfs/${d.id}`} dir="auto">{d.title}</Link> <span className="text-xs text-muted">({d.pageCount} صفحة)</span></li>
            ))}
          </ul>
        </Panel>

        {(c.conflicts.length > 0 || changes.length > 0) && (
          <Panel title="تعارضات وتاريخ التغييرات" className="lg:col-span-2">
            {c.conflicts.map((k) => (
              <div key={k.field} className="mb-3 rounded-lg bg-warn-soft p-3 text-sm">
                <p className="font-medium text-warn">المصادر ما متافقاش: <De>{k.field}</De></p>
                {k.values.map((v) => <p key={v.value}><De>{v.value}</De> — <a className="link" href={v.source} target="_blank" rel="noreferrer">المصدر</a></p>)}
              </div>
            ))}
            {changes.map((h) => <p key={h.id} className="text-xs text-muted"><De>{day(h.at)} · {h.field}: {h.oldValue} → {h.newValue ?? "—"}</De></p>)}
          </Panel>
        )}

        <div id="anschreiben" className="scroll-mt-20 lg:col-span-2">
          <Panel title="Anschreiben — النص اللي خاصك تبدل"><AnschreibenBlock c={c} /></Panel>
        </div>

        <div id="tracker" className="scroll-mt-20 lg:col-span-2">
          <Panel title="واش قدمت لها؟" action={<AppliedBadge status={app?.status} sent={app?.confirmedSent} />}>
            {app?.confirmedSent && <div className="mb-4 rounded-xl border border-ok/30 bg-ok-soft px-4 py-3 font-semibold text-ok" dir="ltr">✓ BEWORBEN — {day(app.appliedAt)}</div>}
            <form action={saveApplication} key={app?.updatedAt?.toISOString() ?? "new"} className="grid gap-3 md:grid-cols-3">
              <input type="hidden" name="companyId" value={c.id} />
              <label><span className="label">الحالة</span>
                <select name="status" defaultValue={app?.status ?? "Nicht beworben"} className="field">
                  {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{k} — {v}</option>)}
                </select>
              </label>
              <Field label="تاريخ التقديم" name="appliedAt" type="date" value={app?.appliedAt} />
              <Field label="الإيميل المستعمل" name="email" value={app?.email ?? c.email} />
              <Field label="المسؤول" name="contact" value={app?.contact ?? c.contactName} />
              <Field label="الطريقة" name="method" value={app?.method ?? c.applicationMethod} />
              <Field label="الوثائق اللي صيفطتي" name="documents" value={app?.documents} />
              <Field label="تاريخ الجواب" name="responseAt" type="date" value={app?.responseAt} />
              <Field label="تاريخ المتابعة" name="followUpAt" type="date" value={app?.followUpAt} />
              <Field label="تاريخ المقابلة" name="interviewAt" type="date" value={app?.interviewAt} />
              <Field label="النتيجة النهائية" name="outcome" value={app?.outcome} />
              <label className="md:col-span-2"><span className="label">ملاحظات</span><textarea name="notes" defaultValue={app?.notes ?? ""} rows={2} className="field" dir="auto" /></label>
              <label className="flex items-center gap-2 text-sm font-medium text-ink md:col-span-2">
                <input type="checkbox" name="confirmed" defaultChecked={app?.confirmedSent} className="h-4 w-4 accent-[#0f7a55]" />
                كنأكد أنني صيفطت الترشيح فعلا
              </label>
              <Submit>سجل</Submit>
            </form>
            <div className="mt-5 border-t border-line pt-4">
              <h3 className="mb-2 text-sm font-semibold">تاريخ المراسلات</h3>
              {comms.map((m) => <p key={m.id} className="border-b border-line/60 py-2 text-sm"><De className="me-2 text-xs text-muted">{day(m.date)} · {m.channel}</De><span dir="auto">{m.text}</span></p>)}
              <form action={addCommunication} className="mt-3 flex flex-wrap gap-2">
                <input type="hidden" name="companyId" value={c.id} />
                <input type="date" name="date" className="field !w-40" />
                <select name="channel" className="field !w-32"><option>E-Mail</option><option>Telefon</option><option>Portal</option><option>Post</option></select>
                <input name="text" required placeholder="شنو وقع؟" className="field !w-auto flex-1" />
                <Submit className="btn">زيد</Submit>
              </form>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
