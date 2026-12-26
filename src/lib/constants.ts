export const STATES: Record<string, string> = {
  BADEN_WUERTTEMBERG: "Baden-Württemberg",
  BAYERN: "Bayern",
  BERLIN: "Berlin",
  BRANDENBURG: "Brandenburg",
  BREMEN: "Bremen",
  HAMBURG: "Hamburg",
  HESSEN: "Hessen",
  MECKLENBURG_VORPOMMERN: "Mecklenburg-Vorpommern",
  NIEDERSACHSEN: "Niedersachsen",
  NORDRHEIN_WESTFALEN: "Nordrhein-Westfalen",
  RHEINLAND_PFALZ: "Rheinland-Pfalz",
  SAARLAND: "Saarland",
  SACHSEN: "Sachsen",
  SACHSEN_ANHALT: "Sachsen-Anhalt",
  SCHLESWIG_HOLSTEIN: "Schleswig-Holstein",
  THUERINGEN: "Thüringen",
};
export const STATE_LIST = Object.values(STATES);

export const CLASSIFICATIONS: Record<string, { label: string; ar: string; tone: string }> = {
  confirmed_2027: { label: "Confirmed 2027", ar: "مؤكدة 2027", tone: "blue" },
  confirmed_2028: { label: "Confirmed 2028", ar: "مؤكدة 2028", tone: "blue" },
  exact_provider: { label: "Exact Provider", ar: "كتكوّن فنفس التخصص، بلا بلاصة حالية", tone: "navy" },
  historical: { label: "Historical Provider", ar: "دليل قديم فقط", tone: "grey" },
  unknown: { label: "Current Status Unknown", ar: "الحالة الحالية ما معروفاش", tone: "amber" },
  potential: { label: "Potential Company", ar: "شركة محتملة (التكوين ما تأكدش)", tone: "grey" },
  related: { label: "Related Occupation", ar: "مهنة قريبة ماشي هي", tone: "grey" },
  not_relevant: { label: "Not Relevant", ar: "ما عندهاش علاقة", tone: "grey" },
};

export const PRIORITIES: Record<string, string> = {
  A: "A — قدّم ليها هي اللولة",
  B: "B — مرشحة قوية",
  C: "C — ممكنة",
  D: "D — أولوية ضعيفة / خاصها بحث",
};

export const STATUSES: Record<string, string> = {
  "Nicht beworben": "ما قدمتش",
  "Recherche läuft": "كنبحث عليها",
  "Bereit zur Bewerbung": "واجد نقدم",
  "Bewerbung vorbereitet": "الملف واجد",
  Beworben: "قدمت",
  "Warte auf Antwort": "كنتسنى الجواب",
  "Antwort erhalten": "وصلني جواب",
  "Positive Rückmeldung": "جواب إيجابي",
  Vorstellungsgespräch: "مقابلة",
  "Weitere Unterlagen angefordert": "طلبو وثائق أخرى",
  "Absage erhalten": "رفضو",
  "Nachfassen erforderlich": "خاصني نعاود نتواصل",
  "Stelle besetzt": "البلاصة تعمرات",
  Geschlossen: "مسدود",
};
/** Statuses that can only be true if an application was actually sent */
export const SENT_STATUSES = [
  "Beworben",
  "Warte auf Antwort",
  "Antwort erhalten",
  "Positive Rückmeldung",
  "Vorstellungsgespräch",
  "Weitere Unterlagen angefordert",
  "Absage erhalten",
  "Nachfassen erforderlich",
];

export const SECTORS: [string, RegExp][] = [
  ["Sondermaschinenbau", /sondermaschin/i],
  ["Werkzeugmaschinenbau", /werkzeugmaschin|fräsmaschin|drehmaschin|schleifmaschin/i],
  ["Verpackungsmaschinenbau", /verpackungsmaschin|verpackungstechnik|abfüll/i],
  ["Fördertechnik", /fördertechnik|förderanlag|förderband|krananlag|\bkrane\b|intralogistik|aufzüg/i],
  ["Automatisierungstechnik", /automatisierung|robotik|automation/i],
  ["Pumpen- und Armaturenbau", /\bpumpen|armaturen|ventiltechnik|\bventile\b/i],
  ["Nutzfahrzeugbau", /nutzfahrzeug|anhänger|fahrzeugaufbau|sonderfahrzeug|feuerwehrfahrzeug/i],
  ["Fahrzeugbau", /fahrzeugbau|automotive|automobil/i],
  ["Landmaschinenbau", /landmaschin|landtechnik|erntemaschin|agrartechnik/i],
  ["Luftfahrttechnik", /luftfahrt|aerospace|flugzeug|aviation/i],
  ["Schiffbau", /schiffbau|werft|maritim|marine/i],
  ["Medizintechnik", /medizintechnik|medical|dental/i],
  ["Apparatebau", /apparatebau|behälterbau|druckbehälter|wärmetauscher/i],
  ["Industrieanlagenbau", /industrieanlag|kraftwerk|verfahrenstechnik/i],
  ["Anlagenbau", /anlagenbau|anlagentechnik/i],
  ["Metallverarbeitung", /metallverarbeit|metallbau|blechbearbeit|stahlbau|gießerei|zerspan|umformtechnik/i],
  ["Maschinenbau", /maschinenbau|maschinenfabrik|maschinen\b/i],
  ["Technische Geräte", /gerätebau|messtechnik|elektrotechnik|antriebstechnik|getriebe|hydraulik/i],
];

export const PROFILE = {
  name: "Imad Saayd",
  city: "Casablanca, Marokko",
  german: "A2",
  target: "Technischer Produktdesigner – Fachrichtung Maschinen- und Anlagenkonstruktion",
};
