import { like } from "drizzle-orm";
import { db } from "@/db";
import { userState } from "@/db/schema";
import { CheckRow } from "@/components/check-list";
import { PageHeader, Panel } from "@/components/ui";

export const dynamic = "force-dynamic";

const PHASES: [string, string, [string, string, string][]][] = [
  ["دابا — يناير/فبراير 2027", "قدم دابا: أغلب بلايص 2027 كتبدا فغشت/شتنبر.", [
    ["p1-de", "بدا B1 مكثف وحجز تاريخ امتحان", "Goethe ولا telc — التواريخ فالمغرب كتعمر بكري."],
    ["p1-port", "Portfolio CAD: 5 نماذج + رسومات", "SolidWorks: قطع، تجميعة، Stückliste."],
    ["p1-cv", "Lebenslauf بالألمانية بلا مهارات مزيدة", "اكتب SolidWorks Grundkenntnisse."],
    ["p1-zeug", "ترجمة محلفة للباك وكشف النقط", ""],
    ["p1-apply", "صيفط لشركات Priority A", "استعمل صفحة Anschreiben."],
  ]],
  ["مارس — ماي 2027", "المقابلات والعقد.", [
    ["p2-b1", "دوز امتحان B1", "هو المعيار المعتاد للفيزا."],
    ["p2-int", "تمرن على المقابلة بالألمانية", ""],
    ["p2-test", "وجد Einstellungstest (رياضيات، فيزياء، تصور فالفضاء)", ""],
    ["p2-zab", "سول على Zeugnisbewertung / Anerkennung للباك", "anabin / ZAB — ما تفترضش المعادلة."],
    ["p2-follow", "تابع الترشيحات اللي ما جاوبوش بعد أسبوعين", ""],
  ]],
  ["ماي — غشت 2027", "الفيزا والانتقال (إلا جاك العقد).", [
    ["p3-contract", "Ausbildungsvertrag موقع", ""],
    ["p3-visa", "موعد الفيزا §16a فالسفارة/TLS", "تأكد من اللائحة الرسمية ومن الأجرة المطلوبة للمعيشة."],
    ["p3-house", "قلب على السكن قرب مكان التكوين", ""],
    ["p3-ins", "تأمين صحي", ""],
  ]],
  ["خطة B — Start 2028", "إلا ما جاش العقد فـ 2027.", [
    ["p4-b2", "وصل لـ B2", ""],
    ["p4-cad", "طور CAD (تجميعات معقدة، تفاوتات)", ""],
    ["p4-early", "قدم من الصيف ديال 2027 لبلايص 2028", "زيد دفعة بحث فـ «البحث العميق»."],
  ]],
];

export default async function Roadmap() {
  const state = await db.select().from(userState).where(like(userState.key, "roadmap:%"));
  const done = new Set(state.filter((s) => s.value === true).map((s) => s.key));
  return (
    <>
      <PageHeader title="خطة التطوير" sub="خطة مقترحة، ماشي مؤهلات عندك. علّم غير اللي درتي فعلا." />
      <div className="grid gap-5 lg:grid-cols-2">
        {PHASES.map(([title, sub, items]) => (
          <Panel key={title} title={title} pad={false} action={<span className="num text-xs text-muted">{items.filter(([k]) => done.has("roadmap:" + k)).length}/{items.length}</span>}>
            <p className="border-b border-line bg-paper/60 px-5 py-2 text-xs text-muted">{sub}</p>
            <div className="divide-y divide-line/70">{items.map(([k, t, n]) => <CheckRow key={k} id={"roadmap:" + k} done={done.has("roadmap:" + k)} title={t} note={n} />)}</div>
          </Panel>
        ))}
      </div>
    </>
  );
}
