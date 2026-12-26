import Link from "next/link";
import { inArray, like } from "drizzle-orm";
import { db } from "@/db";
import { companies, userState } from "@/db/schema";
import { setSkillLevel } from "@/lib/actions";
import { EXACT_CLASSES } from "@/lib/queries";
import { LEVELS, SKILL_INFO, type Level } from "@/lib/skills";
import { Badge, De, PageHeader, Panel } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Skills() {
  const [rows, state] = await Promise.all([
    db.select({ id: companies.id, name: companies.name, skills: companies.skills, fit: companies.fitScore }).from(companies).where(inArray(companies.classification, EXACT_CLASSES)),
    db.select().from(userState).where(like(userState.key, "skill:%")),
  ]);
  const agg = new Map<string, { req: number; pref: number; all: number; who: { id: string; name: string; fit: number; level: string }[] }>();
  for (const c of rows)
    for (const s of c.skills) {
      const e = agg.get(s.skill) ?? { req: 0, pref: 0, all: 0, who: [] };
      e.all++;
      if (s.level === "required") e.req++;
      if (s.level === "preferred") e.pref++;
      if (s.level !== "mentioned") e.who.push({ id: c.id, name: c.name, fit: c.fit, level: s.level });
      agg.set(s.skill, e);
    }
  const withAds = rows.filter((r) => r.skills.length).length;
  const mine = new Map(state.map((s) => [s.key.slice(6), s.value as Level]));
  const list = [...agg].sort((a, b) => b[1].req - a[1].req || b[1].all - a[1].all).map(([skill, v]) => {
    const info = SKILL_INFO[skill];
    const level: Level = mine.get(skill) ?? info?.level ?? "need";
    const priority = level === "have" ? "—" : v.req / Math.max(1, withAds) > 0.2 || skill === "Deutschkenntnisse" ? "عالية" : v.all / Math.max(1, withAds) > 0.2 ? "متوسطة" : "ضعيفة";
    return { skill, ...v, info, level, priority };
  });

  return (
    <>
      <PageHeader image="/images/team.jpg" title="المهارات" sub={`من ${withAds} شركة مكوّنة فنفس التخصص وعندها نص إعلان. «مطلوبة» كتحسب غير إلا بانت فقسم الشروط.`} actions={<Link href="/roadmap" className="btn">خطة التطوير</Link>} />
      <div className="grid gap-5 lg:grid-cols-3">
        {(["have", "partial", "need"] as Level[]).map((lv) => (
          <Panel key={lv} title={lv === "have" ? "✓ عندي — Already Have" : lv === "partial" ? "◐ جزئيا — Partially Have" : "○ خاصني نطور — Need to Develop"}>
            <div className="flex flex-wrap gap-1.5">
              {list.filter((s) => s.level === lv).map((s) => <Badge key={s.skill} tone={lv === "have" ? "green" : lv === "partial" ? "blue" : "amber"}><bdi>{s.skill}</bdi></Badge>)}
              {!list.some((s) => s.level === lv) && <span className="text-sm text-muted">والو دابا</span>}
            </div>
          </Panel>
        ))}
      </div>
      <h2 className="mt-8 mb-3 text-lg font-semibold">شنو خاصني نطور؟</h2>
      <div className="space-y-3">
        {list.map((s) => (
          <details key={s.skill} className="panel group">
            <summary className="flex cursor-pointer flex-wrap items-center gap-3 px-5 py-3.5">
              <De className="w-64 font-semibold text-ink">{s.skill}</De>
              <Badge tone={s.level === "have" ? "green" : s.level === "partial" ? "blue" : "amber"}>{LEVELS[s.level]}</Badge>
              <span className="num text-xs text-muted">مطلوبة: {s.req} · مفضلة: {s.pref} · مذكورة: {s.all}</span>
              <span className="ms-auto text-xs text-muted">أولوية: {s.priority}</span>
            </summary>
            <div className="grid gap-5 border-t border-line p-5 text-sm md:grid-cols-2">
              <div className="space-y-2">
                <p><b>علاش مهمة:</b> {s.info?.why ?? "مذكورة فالإعلانات."}</p>
                <p><b>المستوى ديالي:</b> {s.info?.mine ?? "ما موثقش."}</p>
                <p><b>طريقة التعلم:</b> {s.info?.path}</p>
                <p><b>كيفاش نبينها:</b> {s.info?.demo}</p>
                {!!s.info?.materials.length && <p><b>موارد:</b> {s.info.materials.map(([n, u]) => <a key={u} href={u} target="_blank" rel="noreferrer" className="link me-3"><bdi>{n}</bdi> ↗</a>)}</p>}
                <form action={setSkillLevel} className="flex items-center gap-2 pt-1">
                  <input type="hidden" name="skill" value={s.skill} />
                  <select name="level" defaultValue={s.level} className="field !w-48">{Object.entries(LEVELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                  <button className="btn">بدل المستوى</button>
                </form>
                <p className="text-xs text-muted">هاد التغيير ما كيتزادش فالـ CV ديالك.</p>
              </div>
              <div>
                <b>شركات كتطلبها ({s.who.length})</b>
                <ul className="mt-1 space-y-1">
                  {s.who.sort((a, b) => b.fit - a.fit).slice(0, 8).map((c) => (
                    <li key={c.id} className="flex justify-between gap-2"><Link href={`/companies/${c.id}`} className="link truncate" dir="auto">{c.name}</Link><span className="shrink-0 text-xs text-muted">{c.level === "required" ? "required" : "preferred"}</span></li>
                  ))}
                  {!s.who.length && <li className="text-muted">ما مذكورة كشرط صريح عند حتى وحدة.</li>}
                </ul>
              </div>
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
