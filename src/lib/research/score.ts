import type { Assessment, ScoreRow } from "../types";

export type ScoreInput = {
  classification: string;
  kind: string;
  has2027: boolean;
  has2028: boolean;
  schoolReq: string | null;
  germanReq: string | null;
  internationalInfo: string | null;
  skills: { skill: string; level: string }[];
  cad: string[];
  email: string | null;
  emailCategory: string | null;
  emailSource: string | null;
  portalUrl: string | null;
  contactName: string | null;
  city: string | null;
  street: string | null;
  website: string | null;
  description: string | null;
  products: string[];
  trainingStart: string | null;
  hasBa: boolean;
  hasOfficialSite: boolean;
  officialExact: boolean;
  lastChecked: Date;
  conflicts: number;
  applicationMethod: string | null;
  salary: string | null;
};

export function germanLevel(req: string | null): "B2+" | "sehr gut" | "B1" | "gut" | "A2" | null {
  if (!req) return null;
  if (/\b(B2|C1|C2)\b|fließend|verhandlungssicher|muttersprach/i.test(req)) return "B2+";
  if (/sehr gut/i.test(req)) return "sehr gut";
  if (/\bB1\b/i.test(req)) return "B1";
  if (/\bA2\b|grundkenntnisse/i.test(req)) return "A2";
  if (/gut/i.test(req)) return "gut";
  return null;
}

const negInternational = (s: string) => /(nicht|keine).{0,40}(berücksichtig|möglich|annehmen)/i.test(s);

export function score(c: ScoreInput) {
  const rows: ScoreRow[] = [];
  const add = (factor: string, max: number, points: number | null, reason: string) => rows.push({ factor, max, points, reason });

  const cls = c.classification;
  const exactPts: Record<string, number> = { confirmed_2027: 20, confirmed_2028: 20, exact_provider: 18, historical: 10, unknown: 12 };
  add(
    "Exact occupation match",
    20,
    cls in exactPts ? exactPts[cls] : cls === "related" ? 4 : null,
    cls in exactPts
      ? "Fachrichtung Maschinen- und Anlagenkonstruktion مذكورة فالمصدر."
      : cls === "related"
        ? "غير مهنة قريبة، ماشي التخصص ديالك."
        : "ما كاين حتى دليل أن هاد الشركة كتكوّن فهاد المهنة.",
  );
  add(
    "Current training opportunity",
    15,
    c.has2027 || c.has2028 ? 15 : cls === "exact_provider" ? 4 : null,
    c.has2027 || c.has2028
      ? `إعلان رسمي فالـ Bundesagentur للـ ${[c.has2027 && "2027", c.has2028 && "2028"].filter(Boolean).join(" و ")}.`
      : "ما لقينا حتى إعلان مفتوح لـ 2027/2028.",
  );
  const s = c.schoolReq ?? "";
  if (!s) add("Match with educational background", 15, null, "المستوى الدراسي المطلوب ما منشورش.");
  else if (/abitur|fachhochschulreife|HOCHSCHUL/i.test(s) && !/mittler|real|MITTLERE/i.test(s))
    add("Match with educational background", 15, 7, "كيطلبو Abitur/FHR. الباك المغربي ماشي أوتوماتيكيا Abitur — خاصك Zeugnisbewertung.");
  else add("Match with educational background", 15, 11, "المطلوب Mittlere Reife ولا Hauptschule. الباك ديالك فـ Sciences Mécaniques مناسب للتخصص، ولكن الاعتراف خاصو يتأكد (11.73/20).");

  const cadOther = c.cad.filter((x) => ["CATIA", "Siemens NX", "Creo / Pro-E", "Autodesk Inventor", "AutoCAD", "Solid Edge", "HiCAD"].includes(x));
  if (!c.skills.length) add("Match with technical skills", 10, null, "الإعلان ما ذكرش مهارات تقنية.");
  else if (c.cad.includes("SolidWorks")) add("Match with technical skills", 10, 10, "كيخدمو بـ SolidWorks اللي عندك فيه أساس.");
  else if (cadOther.length) add("Match with technical skills", 10, 5, `كيذكرو ${cadOther.join(", ")} — ما عندكش فيه تجربة، ولكن أساس 3D كيعاون.`);
  else add("Match with technical skills", 10, 7, "المطلوب (رسم تقني، رياضيات، تصور فالفضاء) قريب من التكوين ديالك.");

  const g = germanLevel(c.germanReq);
  const gp = { "B2+": 1, "sehr gut": 2, B1: 5, gut: 4, A2: 10 } as const;
  add("German language compatibility", 10, g ? gp[g] : null, g ? `المطلوب: ${g}. عندك دابا A2.` : "مستوى الألمانية ما منشورش.");

  const intl = c.internationalInfo;
  add(
    "International application accessibility",
    10,
    intl ? (negInternational(intl) ? 0 : 9) : null,
    intl ? (negInternational(intl) ? "الإعلان كيقول ما كيقبلوش من الخارج." : "كاين نص كيهضر على الترشيحات الدولية/الفيزا.") : "ما منشور والو على المترشحين من الخارج.",
  );
  const specific = c.emailCategory && c.emailCategory !== "Allgemeiner Kontakt" && c.emailCategory !== "Sonstige Firmenadresse";
  add("Verified application contact", 5, c.email ? (specific ? 5 : 2) : null, c.email ? `${c.emailCategory}: منشور فمصدر رسمي.` : "ما كاين إيميل مؤكد.");
  add("Clarity of application procedure", 5, c.applicationMethod ? (c.email || c.portalUrl ? 5 : 2) : c.portalUrl ? 3 : null, c.applicationMethod ?? "الطريقة ما واضحاش.");
  add("Training location practicality", 5, c.city ? 5 : null, c.city ? "نتا مستعد تنتقل لأي بلاصة فألمانيا." : "بلاصة التكوين ما معروفاش.");
  const info = [c.website, c.description, c.street, c.products.length, c.salary].filter(Boolean).length;
  add("Quality of available company information", 5, info, `${info}/5: موقع، وصف، عنوان، منتوجات، أجرة.`);

  let fit = rows.reduce((a, r) => a + (r.points ?? 0), 0);
  if (c.kind !== "company") fit = Math.min(fit, 49);

  const conf: ScoreRow[] = [];
  const ac = (factor: string, max: number, points: number, reason: string) => conf.push({ factor, max, points, reason });
  ac("Official source quality", 30, c.hasBa && c.hasOfficialSite ? 30 : c.hasBa ? 24 : c.hasOfficialSite ? 22 : 0, [c.hasBa && "Bundesagentur für Arbeit", c.hasOfficialSite && "الموقع الرسمي"].filter(Boolean).join(" + ") || "—");
  const exactEvidence = ["confirmed_2027", "confirmed_2028", "exact_provider"].includes(cls) ? 20 : cls === "unknown" || cls === "historical" ? 12 : 0;
  ac("Exact occupation evidence", 20, exactEvidence, exactEvidence ? "Fachrichtung مكتوبة فالمصدر" : "ما كايناش");
  ac("Email verification", 15, c.email ? 15 : 0, c.email ? "الإيميل مقروي حرفيا من المصدر" : "ما كاينش");
  ac("Address verification", 10, c.street ? 10 : c.city ? 5 : 0, c.street ? "عنوان كامل" : c.city ? "غير المدينة/PLZ" : "ما كاينش");
  ac("Vacancy evidence", 10, c.has2027 || c.has2028 ? 10 : 0, c.has2027 || c.has2028 ? "إعلان بتاريخ البداية" : "ما كاينش");
  const age = (Date.now() - c.lastChecked.getTime()) / 864e5;
  ac("Information freshness", 10, age < 30 ? 10 : age < 90 ? 6 : 2, `تأكدنا هادي ${Math.max(0, Math.round(age))} يوم`);
  ac("Consistency between sources", 5, c.conflicts ? 0 : c.hasBa && c.hasOfficialSite ? 5 : 3, c.conflicts ? `${c.conflicts} تعارض` : "بلا تعارض ظاهر");
  const confidence = conf.reduce((a, r) => a + (r.points ?? 0), 0);

  const confirmed = c.has2027 || c.has2028;
  const b2 = g === "B2+" || g === "sehr gut";
  const applyWay = Boolean(c.email || c.portalUrl || c.contactName);
  let priority = "D";
  if (c.kind === "company") {
    if (confirmed && fit >= 66 && c.email && !b2) priority = "A";
    else if ((confirmed && fit >= 52 && applyWay) || (cls === "exact_provider" && fit >= 55)) priority = "B";
    else if (confirmed || ["exact_provider", "unknown", "historical"].includes(cls)) priority = "C";
  }

  const unknown = rows.filter((r) => r.points === null).map((r) => r.factor);
  const a: Assessment = {
    why: [],
    matches: [],
    gaps: [],
    germanA2:
      g === "A2" ? "حسب النص المنشور، A2 كافي." : g ? `لا — النص المنشور كيطلب أكثر من A2 (${g}).` : "ما معروفش: الإعلان ما حددش المستوى.",
    germanNeeded: c.germanReq ?? "ما منشورش. عملياً: الفيزا ديال Ausbildung كتطلب عادة B1، والمدرسة المهنية بالألمانية — استهدف B2.",
    certificate: c.germanReq && /zertifikat|nachweis/i.test(c.germanReq) ? c.germanReq : "الشركة ما نشرات والو على شهادة. للفيزا: عادة B1 (ولا A2 + تأكيد من الشركة).",
    international: intl ?? "ما معروفش — خاصك تسول الشركة مباشرة. ما تفترضش أنهم كيقبلو من الخارج.",
    remote: c.email ? "تقدر تصيفط الملف بالإيميل من المغرب؛ القبول ديال المترشح من الخارج ما مؤكدش." : c.portalUrl ? "كاين بورطاي أونلاين؛ تقدر تعمرو من المغرب." : "ما معروفش.",
    relocation: "ما كاين حتى شرط منشور أنك تكون ساكن فألمانيا قبل ما تقدم.",
    qualifications: c.schoolReq ?? "ما منشورش.",
    preferred: c.skills.filter((k) => k.level !== "mentioned").map((k) => k.skill),
    missing: [],
    next: [],
  };
  if (confirmed) a.why.push("عندها إعلان رسمي فنفس التخصص ديالك للعام المستهدف.");
  else if (cls === "exact_provider") a.why.push("كتكوّن فنفس التخصص، مزيانة لترشيح استباقي (Initiativbewerbung).");
  else if (cls === "potential") a.why.push("شركة صناعية فمجال قريب، ولكن التكوين ديالك ما تأكدش فيها.");
  else if (cls === "related") a.why.push("كتكوّن فمهنة قريبة؛ سولهم واش كيكوّنو حتى فـ Produktdesigner MAK.");
  if (c.products.length) a.why.push(`المنتوجات: ${c.products.join(", ")}.`);
  if (/mittler|real|MITTLERE|haupt/i.test(s)) a.matches.push("الباك فـ Sciences et Technologies Mécaniques قريب بزاف من المهنة.");
  if (c.skills.some((k) => k.skill === "Technisches Zeichnen")) a.matches.push("عندك أساس فالرسم التقني و 2D/3D.");
  if (c.skills.some((k) => /3D-CAD|Baugruppen/.test(k.skill))) a.matches.push("عندك أساس SolidWorks (قطع 3D وتجميعات بسيطة).");
  if (b2) a.gaps.push("الألمانية: كيطلبو مستوى عالي، نتا دابا A2.");
  else if (g !== "A2") a.gaps.push("A2 ديالك غالباً أقل من المطلوب للفيزا (B1) — ما عندكش شهادة.");
  if (cadOther.length && !c.cad.includes("SolidWorks")) a.gaps.push(`ما عندكش تجربة فـ ${cadOther.join(", ")}.`);
  if (/abitur/i.test(s) && !/mittler|real/i.test(s)) a.gaps.push("الشرط الدراسي عالي وخاصو معادلة.");
  a.missing = unknown;
  if (!confirmed) a.next.push("دخل لموقع الشركة وتأكد واش البلاصة محلولة لـ 2027/2028.");
  a.next.push(c.email ? `صيفط الملف لـ ${c.email} (بعد ما تبدل النص فالـ PDF ديالك).` : c.portalUrl ? "قدم من البورطاي الرسمي." : "قلب على إيميل الترشيح فصفحة Karriere ولا Impressum.");
  if (!intl) a.next.push("سول: «Nehmen Sie auch Bewerbungen aus Marokko an?»");
  if (g !== "A2") a.next.push("وجد شهادة B1 (Goethe/telc) ومن بعد B2.");

  return { fit, rows, confidence, conf, priority, assessment: a };
}
