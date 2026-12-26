import { RestoreForm } from "@/components/restore-form";
import { PageHeader, Panel } from "@/components/ui";

export default function Settings() {
  const groups: [string, string][] = [
    ["companies", "كل الشركات"],
    ["emails", "الإيميلات المؤكدة"],
    ["applications", "تتبع الترشيحات"],
    ["report", "تقرير البحث (حسب الولاية)"],
  ];
  return (
    <>
      <PageHeader title="النسخ الاحتياطي والإعدادات" />
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="تصدير">
          <ul className="space-y-3">
            {groups.map(([t, l]) => (
              <li key={t} className="flex flex-wrap items-center gap-2">
                <span className="w-48 text-sm">{l}</span>
                {["xlsx", "csv", "json"].map((f) => <a key={f} className="btn !py-1 !text-xs" href={`/api/export?type=${t}&format=${f}`}>{f.toUpperCase()}</a>)}
              </li>
            ))}
          </ul>
          <div className="mt-5 border-t border-line pt-4">
            <a className="btn btn-primary" href="/api/export?type=backup">نسخة كاملة ديال قاعدة البيانات (JSON)</a>
            <p className="mt-2 text-xs text-muted">فيها البحث، الترشيحات، الملاحظات والوثائق ديالك. خزنها فبلاصة خاصة.</p>
          </div>
        </Panel>
        <Panel title="استرجاع نسخة"><RestoreForm /></Panel>
        <Panel title="كيفاش كيتحفظ كلشي بلا login" className="lg:col-span-2">
          <ul className="list-inside list-disc space-y-1.5 text-sm">
            <li>كلشي كيتخزن فقاعدة PostgreSQL ديال هاد التطبيق، ماشي فالمتصفح. أي جهاز حل نفس الرابط كيشوف نفس المعطيات.</li>
            <li><b>ما كاين حتى حماية بالحساب:</b> أي واحد عندو الرابط يقدر يقرا، يبدل، يمسح ويحمل المعطيات. ما تشاركوش. إلا بغيتي حماية بلا حساب، خليه محلي ولا وراء VPN / تقييد IP عند المستضيف.</li>
            <li>محركات البحث مطلوب منها ما تفهرسش الصفحات (noindex) — هادا ماشي حماية.</li>
            <li>إلا تعاود تنصاب القاعدة من الصفر، كيتحمل تلقائيا البحث اللي جا مع المشروع (data/seed). الترشيحات والوثائق ديالك لا — دير نسخة احتياطية بانتظام.</li>
          </ul>
        </Panel>
      </div>
    </>
  );
}
