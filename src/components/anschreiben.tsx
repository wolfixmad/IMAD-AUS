import type { companies } from "@/db/schema";
import { CopyButton } from "./client";
import { Badge } from "./ui";

type C = typeof companies.$inferSelect;

export function anschreibenFields(c: C) {
  const salutation =
    c.contactSalutation === "Frau" ? `Sehr geehrte Frau ${c.contactLastName},` : c.contactSalutation === "Herr" ? `Sehr geehrter Herr ${c.contactLastName},` : "Sehr geehrte Damen und Herren,";
  const person = c.contactName;
  return [
    { ph: "[Unternehmensname]", label: "Unternehmensname", value: c.name, missing: "" },
    { ph: "[Ansprechpartner/in]", label: "Ansprechpartner/in", value: person, missing: "ما كاين حتى مسؤول مؤكد — حيد هاد السطر من الـ PDF." },
    { ph: "[Straße und Hausnummer]", label: "Straße und Hausnummer", value: c.street, missing: "الزنقة ما مؤكداش — شوف Impressum فموقع الشركة قبل ما تصيفط." },
    { ph: "[PLZ und Ort]", label: "PLZ und Ort", value: c.plz && c.city ? `${c.plz} ${c.city}` : null, missing: "PLZ/Ort ما مؤكدش." },
    { ph: "Sehr geehrte Damen und Herren,", label: "Anrede", value: salutation, missing: "" },
    { ph: "[1-2 Sätze: Warum gerade dieses Unternehmen?]", label: "Warum gerade dieses Unternehmen?", value: c.paragraph, missing: "ما عندناش معلومات مؤكدة كافية على منتوجات الشركة. ما غاديش نكتبو جملة عامة — قرا موقعهم أولا." },
  ];
}

export function AnschreibenBlock({ c }: { c: C }) {
  const fields = anschreibenFields(c);
  const all = fields.map((f) => `${f.label}:\n${f.value ?? "— (nicht verifiziert)"}`).join("\n\n");
  return (
    <div>
      <ul className="divide-y divide-line">
        {fields.map((f) => (
          <li key={f.label} className="grid gap-2 py-3.5 md:grid-cols-[220px_1fr_auto] md:items-start">
            <div dir="ltr">
              <p className="text-sm font-semibold text-ink">{f.label}</p>
              <p className="text-[11px] text-muted">بدل: {f.ph}</p>
            </div>
            {f.value ? (
              <p dir="ltr" lang="de" className="rounded-lg bg-paper px-3 py-2 text-[15px] text-ink">{f.value}</p>
            ) : (
              <p className="rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">{f.missing}</p>
            )}
            {f.value ? <CopyButton text={f.value} /> : <span />}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <CopyButton text={all} label="نسخ معلومات Anschreiben (6)" className="!px-4 !py-2 !text-sm !border-ink !bg-ink !text-white" />
        {c.paragraph && (c.paragraphSource === "curated" ? <Badge tone="blue">فقرة مكتوبة على حساب البحث فهاد الشركة</Badge> : <Badge tone="amber">فقرة مبنية على المنتوجات اللي لقينا — قراها وتأكد قبل ما تصيفط</Badge>)}
      </div>
      <p className="mt-3 text-xs text-muted">الموقع ما كيبدل والو فالـ PDF الأصلي ديالك. انسخ النص وبدلو بيدك.</p>
    </div>
  );
}
