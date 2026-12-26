import { SECTORS } from "../constants";
import type { SkillHit } from "../types";

export function nameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/&amp;/g, "&")
    .replace(/\b(gmbh|mbh|ggmbh|co\.?\s?kg|kg|kgaa|ag|se|ohg|ug|e\.\s?k\.?|ek|inc|ltd|haftungsbeschränkt|co)\b\.?/g, " ")
    .replace(/[&+]/g, " ")
    .replace(/[^a-z0-9äöüß]+/g, " ")
    .trim();
}

export function cleanName(n: string) {
  return n.replace(/\s+/g, " ").trim();
}

export const legalFormIn = (n: string) => /\b(GmbH|AG|SE|KG|KGaA|e\.\s?K\.|OHG|mbH|UG)\b/.test(n);

export function companyKind(name: string, agency: boolean): "company" | "school" | "agency" {
  if (agency || /personalservice|personaldienst|zeitarbeit|personalmanagement|personalvermittlung/i.test(name)) return "agency";
  if (
    /schule|berufskolleg|akademie|bildungs|berufsfachschul|berufsförderung|\bbfw\b|\bbbz\b|\btüv\b|dekra|\bkolleg\b|lehrinstitut|ausbildungszentrum|ausbildungsverbund|weiterbildung|e\.\s?V\.|institut für beruf|technikerschule|lette verein|deutsche angestellten/i.test(
      name,
    )
  )
    return "school";
  return "company";
}

const BAD_LOCAL = /datenschutz|privacy|dsb|presse|press|newsletter|vertrieb|sales|einkauf|service@|support|abuse|webmaster|marketing|rechnung|invoice|example|muster|max\.mustermann|sentry|wixpress/i;

export function deobfuscate(t: string) {
  return t
    .replace(/\s*[\[({]\s*(at|ät)\s*[\])}]\s*/gi, "@")
    .replace(/\s*[\[({]\s*(dot|punkt)\s*[\])}]\s*/gi, ".")
    .replace(/&#64;|&#x40;|&commat;/gi, "@")
    .replace(/&#46;/g, ".");
}

export function findEmails(text: string): string[] {
  const m = deobfuscate(text).match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}/g) ?? [];
  const clean = (e: string) =>
    e
      .replace(/^[.-]+/, "")
      .toLowerCase()
      // text runs glued onto the address ("…12355karriere@firma.dewerde")
      .replace(/^\d+(?=(karriere|bewerbung|ausbildung|info|jobs|personal|kontakt)[@._-])/, "")
      .replace(/\.(de|com)(?!$)[a-zäöü]{2,}$/, (tail, tld) => (/^\.(dental|coop|company|community|computer|consulting|construction|design|dev)$/.test(tail) ? tail : "." + tld));
  return [...new Set(m.map(clean))].filter(
    (e) => !BAD_LOCAL.test(e) && !/\.(png|jpe?g|gif|webp|svg|css|js)$/.test(e) && !/^(u003e|20)/.test(e) && e.length < 70,
  );
}

/** Lower rank = better for an Ausbildung application */
export function emailCategory(email: string, fromListing: boolean): { category: string; rank: number; forAusbildung: boolean } {
  const l = email.split("@")[0];
  if (/ausbildungsleit/.test(l)) return { category: "Ausbildungsleitung", rank: 2, forAusbildung: true };
  if (/ausbild|azubi|lehrling/.test(l)) return { category: "Ausbildung", rank: 1, forAusbildung: true };
  if (/recruit|talent/.test(l)) return { category: "Recruiting", rank: 3, forAusbildung: false };
  if (/personal|perso$/.test(l)) return { category: "Personalabteilung", rank: 4, forAusbildung: false };
  if (/bewerb|karriere|career|jobs?$|^job|^hr|[._-]hr/.test(l)) return { category: "HR / Bewerbung", rank: 5, forAusbildung: false };
  if (/^(info|kontakt|contact|mail|office|post|zentrale|hello)/.test(l)) return { category: "Allgemeiner Kontakt", rank: 9, forAusbildung: false };
  // a personal address printed inside the employer's own training ad is the stated recipient
  if (fromListing) return { category: "In der Ausbildungsanzeige genannt", rank: 3, forAusbildung: true };
  return { category: "Sonstige Firmenadresse", rank: 10, forAusbildung: false };
}

const NOT_NAME = /^(Tel|Telefon|Fon|Mail|E-Mail|Email|Fax|Personal|Abteilung|Ausbildung|Human|Straße|Gern|Gerne|Die|Der|Das|Wir|Du|Sie|Bei|Unter|Für|Bitte|Mobil|Ansprech|Leiter|Leitung|Recruiting|Firma|HR|Kontakt|Online|Bewerbung|Zur|Im|In|An|Per|Email|Web)/;

export function findContact(text: string): { name: string; salutation: "Frau" | "Herr" | null; last: string } | null {
  const ctx = /bewerb|ansprech|kontakt|fragen|unterlagen|z\.\s?hd|z\.\s?h\.|händen|wenden|melde|freut sich|auskunft/i;
  const re = /\b(Frau|Herrn?)[ \t]+((?:(?:Dr|Prof)\.(?:-Ing\.)?[ \t]+)*)([A-ZÄÖÜ][a-zäöüßé]+(?:-[A-ZÄÖÜ][a-zäöüß]+)?)((?:[ \t]+(?:von|van|de|zu))?(?:[ \t]+[A-ZÄÖÜ][a-zäöüßé]+(?:-[A-ZÄÖÜ][a-zäöüß]+)?)?)/g;
  for (const m of text.matchAll(re)) {
    const around = text.slice(Math.max(0, m.index - 300), m.index + 120);
    if (!ctx.test(around) || NOT_NAME.test(m[3])) continue;
    let rest = m[4].trim();
    if (rest && NOT_NAME.test(rest.split(/\s+/).pop()!)) rest = "";
    const sal = m[1] === "Frau" ? "Frau" : "Herr";
    const title = m[2].trim() ? m[2].trim().split(/\s+/)[0] + " " : "";
    const full = [m[3], rest].filter(Boolean).join(" ");
    const parts = full.split(/\s+/);
    const vi = parts.findIndex((p) => /^(von|van|de|zu)$/.test(p));
    const last = vi >= 0 ? parts.slice(vi).join(" ") : parts[parts.length - 1];
    return { name: `${sal} ${title}${full}`, salutation: sal, last: title + last };
  }
  // name without stated gender: keep the name, never guess the salutation
  const n = text.match(/Ansprechpartner(?:\(in\)|\/-?in|in|:in)?\s*:\s*\n?\s*([A-ZÄÖÜ][a-zäöüß]+[ \t]+[A-ZÄÖÜ][a-zäöüß-]+)/);
  if (n && !NOT_NAME.test(n[1])) return { name: n[1], salutation: null, last: n[1].split(/\s+/).pop()! };
  return null;
}

export function findPhone(text: string): string | null {
  const m = text.match(/(?:Tel(?:efon)?\.?|Fon|Telefonnummer|Rückfragen unter)\s*[:.]?\s*((?:\+49|0)[\d\s()/.\-–]{6,22}\d)/i);
  return m ? m[1].replace(/\s+/g, " ").trim() : null;
}

export function findAddress(text: string): { street: string; plz: string; city: string } | null {
  const re = /((?:(?:Am|An der|Im|In der|Zum|Zur|Auf dem|Auf der)[ \t]+)?[A-ZÄÖÜ][\wäöüß.\-]*(?:[ \t\-][A-ZÄÖÜa-zäöüß][\wäöüß.\-]*){0,3}?(?:straße|strasse|str\.|Straße|Str\.|weg|Weg|platz|Platz|allee|Allee|ring|Ring|gasse|damm|Damm|chaussee|ufer|park|Park)[ \t]*\d{1,4}(?:[ \t]?[a-z](?![a-z]))?(?:\s?[-–]\s?\d{1,4})?)\s*(?:[,|·•\n\-–]\s*)*(?:D\s?-\s?)?(\d{5})[ \t]+([A-ZÄÖÜ][a-zäöüß]+(?:[\- ](?:(?:an|am|bei|ob|im|der|die) )?[A-ZÄÖÜ][a-zäöüß.]+)?)/;
  const m = text.match(re);
  return m ? { street: m[1].replace(/\s+/g, " ").trim(), plz: m[2], city: m[3].trim() } : null;
}

const PORTALS = /arbeitsagentur|deinjob|azubiyo|ausbildung\.de|aubi-plus|stepstone|indeed|linkedin|xing|facebook|instagram|youtube|tiktok|google|softgarden|personio|concludis|rexx|d-vinci|dvinci|umantis|successfactors|workday|smartrecruiters|join\.com|heyjobs|meinestadt|kununu|jobware|yourfirm|ihk|hwk|ausbildungsstellen|azubi\.de|stellenanzeigen|onlyfy|prescreen|recruitee|talention|wa\.me|whatsapp|goo\.gl|bit\.ly|youtu\.be|apple\.com|bibb\.de|make-it/i;
export const isPortalHost = (h: string) => PORTALS.test(h);

const FREEMAIL = /^(gmail|googlemail|web|gmx|t-online|outlook|hotmail|yahoo|aol|freenet)\./;

export function findWebsite(text: string, emails: string[]): string | null {
  const urls = text.match(/(?:https?:\/\/|www\.)[a-z0-9\-äöü]+(?:\.[a-z0-9\-äöü]+)+/gi) ?? [];
  for (const u of urls) {
    const full = u.startsWith("http") ? u : "https://" + u;
    try {
      const h = new URL(full).hostname;
      if (!PORTALS.test(h)) return "https://" + h.toLowerCase();
    } catch {
      /* ignore */
    }
  }
  for (const e of emails) {
    const d = e.split("@")[1];
    if (d && !FREEMAIL.test(d) && !PORTALS.test(d)) return "https://www." + d;
  }
  return null;
}

export function sectorsOf(text: string): string[] {
  return SECTORS.filter(([, re]) => re.test(text)).map(([s]) => s);
}

const PRODUCTS: [string, RegExp][] = [
  ["Sondermaschinen", /sondermaschinen/i],
  ["Werkzeugmaschinen", /werkzeugmaschinen/i],
  ["Verpackungsmaschinen", /verpackungsmaschinen|verpackungsanlagen/i],
  ["Förderanlagen", /förderanlagen|fördersysteme|förderbänder|fördertechnik/i],
  ["Krananlagen", /krananlagen|\bkrane\b|kransysteme/i],
  ["Pumpen", /\bpumpen(technik|systeme)?\b/i],
  ["Armaturen und Ventile", /armaturen|\bventile\b|ventiltechnik/i],
  ["Getriebe und Antriebstechnik", /getriebe|antriebstechnik/i],
  ["Hydrauliksysteme", /hydraulik/i],
  ["Pressen", /\bpressen(bau)?\b|umformmaschinen/i],
  ["Extrusionsanlagen", /extrusion|extruder/i],
  ["Misch- und Aufbereitungstechnik", /mischtechnik|mischanlagen|mischer\b|aufbereitungsanlagen|aufbereitungstechnik/i],
  ["Zerkleinerungs- und Siebtechnik", /brecher\b|zerkleinerung|siebmaschinen|siebtechnik/i],
  ["Industrieöfen und Thermoprozessanlagen", /industrieofen|industrieöfen|thermoprozess/i],
  ["Trocknungsanlagen", /trocknungsanlagen|trocknungstechnik|\btrockner\b/i],
  ["Filter- und Absauganlagen", /filteranlagen|filtertechnik|absauganlagen|entstaubung/i],
  ["lufttechnische Anlagen", /lufttechni|ventilatoren|klimageräte/i],
  ["Fahrzeugaufbauten", /fahrzeugaufbauten|fahrzeugbau/i],
  ["Anhänger und Auflieger", /anhänger|auflieger/i],
  ["Landmaschinen", /landmaschinen|landtechnik|erntetechnik/i],
  ["Lackier- und Oberflächenanlagen", /lackieranlagen|oberflächentechnik|beschichtungsanlagen/i],
  ["Druckbehälter und Apparate", /druckbehälter|apparatebau|wärmetauscher|wärmeübertrager/i],
  ["Schweißanlagen", /schweißanlagen|schweißtechnik/i],
  ["Prüfstände", /prüfstände|prüfanlagen|prüftechnik/i],
  ["Montage- und Automatisierungsanlagen", /montageanlagen|montageautomation|automatisierungsanlagen|automatisierungslösungen|automatisierungstechnik/i],
  ["Robotiklösungen", /robotik|roboterzellen/i],
  ["Abfüllanlagen", /abfüllanlagen|abfülltechnik|getränkeanlagen/i],
  ["Textilmaschinen", /textilmaschinen/i],
  ["Holzbearbeitungsmaschinen", /holzbearbeitungsmaschinen/i],
  ["Kunststoffmaschinen", /spritzgießmaschinen|kunststoffmaschinen/i],
  ["Turbinen", /turbinen/i],
  ["Kompressoren", /kompressoren|verdichter/i],
  ["Werkzeuge und Formen", /werkzeugbau|formenbau/i],
  ["Aufzüge", /aufzüge|aufzugbau/i],
  ["Reinigungsanlagen", /reinigungsanlagen|reinigungssysteme|reinigungsmaschinen/i],
  ["Recycling- und Umwelttechnik", /recyclinganlagen|recyclingtechnik|umwelttechnik|sortieranlagen/i],
  ["Lebensmittelmaschinen", /lebensmittelmaschinen|bäckereimaschinen|süßwarenmaschinen|lebensmitteltechnik|fleischverarbeitung/i],
  ["Medizintechnik", /medizintechnik/i],
  ["Schiffe und maritime Systeme", /schiffbau|werft\b/i],
  ["Luftfahrtkomponenten", /luftfahrt|flugzeug/i],
  ["Schienenfahrzeugtechnik", /schienenfahrzeug|bahntechnik/i],
  ["Baumaschinen", /baumaschinen|tunnelvortrieb/i],
  ["Stahl- und Anlagenbau", /stahlbau/i],
  ["Lager- und Intralogistiksysteme", /intralogistik|lagertechnik|regalbediengeräte/i],
];
export const productsOf = (text: string) => PRODUCTS.filter(([, re]) => re.test(text)).map(([p]) => p).slice(0, 5);

export const CAD: [string, RegExp][] = [
  ["SolidWorks", /solid\s?works/i],
  ["CATIA", /catia/i],
  ["Siemens NX", /siemens\s?nx|\bNX\b|unigraphics/],
  ["Autodesk Inventor", /\binventor\b/i],
  ["AutoCAD", /auto\s?cad/i],
  ["Creo / Pro-E", /\bcreo\b|pro\s?\/?\s?engineer/i],
  ["Solid Edge", /solid\s?edge/i],
  ["HiCAD", /hicad/i],
  ["SAP", /\bSAP\b/],
];

const SKILLS: [string, RegExp][] = [
  ["3D-CAD-Modellierung", /3d[\s-]*(cad|modell|konstruktion)|cad[\s-]*(system|programm|modell)|\bCAD\b/i],
  ["Technisches Zeichnen", /technische[rsn]? zeichn|zeichnungsableit|fertigungszeichnung|technische zeichnungen/i],
  ["Baugruppen", /baugruppe/i],
  ["Technische Dokumentation", /dokumentation|stücklisten|montageplä|montageanleit/i],
  ["Maße und Toleranzen", /toleranz|bemaßung|passungen/i],
  ["Werkstoffkunde", /werkstoff|materialeigenschaft/i],
  ["Fertigungsverfahren", /fertigungsverfahren|fertigungstechn|bearbeitungsverfahren|montagetechnik/i],
  ["Mathematik", /mathe|geometrie/i],
  ["Physik", /physik/i],
  ["Räumliches Vorstellungsvermögen", /räumlich\w* (vorstellung|denk)|vorstellungsvermögen/i],
  ["Kommunikation", /kommunikation|kontaktfreud/i],
  ["Teamfähigkeit", /team(fähig|geist|work|player|orientier)|im team/i],
  ["Deutschkenntnisse", /deutschkenntnis|deutsche sprache|gutes deutsch|deutsch in wort/i],
  ["EDV / digitale Kompetenz", /\bEDV\b|\bPC\b|computer|IT-kenntnis|MS[\s-]?Office/i],
  ["Sorgfalt / Genauigkeit", /sorgf[aä]lt|genauigkeit|präzis|gewissenhaft/i],
  ["Technisches Verständnis", /technische[sm]? (verständnis|interesse)|interesse an technik|technikbegeister|interesse für technik/i],
];

export function findSkills(text: string): SkillHit[] {
  const reqStart = text.search(/(das bringst du|du bringst|dein profil|ihr profil|anforderungen|voraussetzungen|wir erwarten|was du mitbring|das solltest du|das zeichnet dich|du passt zu uns|deine stärken)/i);
  const offer = reqStart >= 0 ? text.slice(reqStart + 10).search(/(wir bieten|das bieten|deine vorteile|benefits|unser angebot|freu dich auf)/i) : -1;
  const req = reqStart >= 0 ? text.slice(reqStart, offer > 0 ? reqStart + 10 + offer : reqStart + 1500) : "";
  const hits: SkillHit[] = [];
  for (const [skill, re] of [...SKILLS, ...CAD]) {
    if (!re.test(text)) continue;
    let level: SkillHit["level"] = "mentioned";
    const line = req.split(/\n|•/).find((l) => re.test(l));
    if (line) level = /wünschenswert|von vorteil|idealerweise|ideal|gerne/i.test(line) ? "preferred" : "required";
    hits.push({ skill, level });
  }
  return hits;
}

const sentence = (text: string, re: RegExp) =>
  text
    .split(/\n|•|(?<=[.!?])\s+(?=[A-ZÄÖÜ])/)
    .map((s) => s.replace(/^[\s\-*·✓]+/, "").trim())
    .find((s) => s.length > 4 && s.length < 320 && re.test(s)) ?? null;

export const findGerman = (t: string) =>
  sentence(t, /(deutsch(kenntnisse|niveau)|deutschen? sprache|deutsch in wort|gutes deutsch|deutsch.{0,25}\b[ABC][12]\b|\b[BC][12]\b.{0,25}deutsch)/i);
export const findEnglish = (t: string) => sentence(t, /(englischkenntnis|englischen sprache|english|englisch in wort|gutes englisch|grundkenntnisse in englisch)/i);
export const findInternational = (t: string) =>
  sentence(t, /bewerb\w*.{0,60}(aus dem (nicht-eu-)?ausland|internationale)|(internationale|ausländische)n? bewerb|\bvisum\b|drittstaat|aus dem ausland/i);
export const findVisa = (t: string) => sentence(t, /\bvisum\b|aufenthalts(titel|erlaubnis)|arbeitserlaubnis/i);
export const findSalary = (t: string) =>
  sentence(t, /(vergütung|ausbildungsjahr|lehrjahr|gehalt).{0,100}\d[\d.]{2,}(,\d\d)?\s?(€|eur)|\d[\d.]{2,}(,\d\d)?\s?(€|eur(o)?).{0,80}(ausbildungsjahr|lehrjahr|vergütung|brutto)/i);
export const findDeadline = (t: string) => sentence(t, /bewerbungs(frist|schluss)|bewerb\w*.{0,50}bis (zum )?\d{1,2}\.\s?(\d{1,2}\.|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember)/i);
export const findDuration = (t: string) => {
  const m = t.match(/(3[,.]5|dreieinhalb|3\s?½|3 1\/2|drei|3)\s?Jahre/i);
  return m ? m[0] : null;
};
export const findSchool = (t: string) =>
  sentence(t, /(realschul|mittlere[rn]? (reife|bildungs|schulabschluss)|mittlere reife|abitur|fachhochschulreife|hauptschul|fachoberschulreife|sekundarabschluss|schulabschluss)/i);

const BENEFITS: [string, RegExp][] = [
  ["Übernahmechancen", /übernahme/i],
  ["30 Tage Urlaub", /30 (urlaubs)?tage/i],
  ["Urlaubs-/Weihnachtsgeld", /urlaubsgeld|weihnachtsgeld|13\. gehalt/i],
  ["Fahrtkosten / Jobticket", /fahrtkosten|jobticket|deutschlandticket|fahrgeld/i],
  ["Altersvorsorge", /altersvorsorge|altersversorgung/i],
  ["Unterkunft / Wohnheim", /wohnheim|unterkunft|azubi-?wohnung|wohnungssuche/i],
  ["Laptop / Tablet", /laptop|notebook|ipad|tablet/i],
  ["Kantine", /kantine|betriebsrestaurant/i],
  ["Flexible Arbeitszeiten", /flexible arbeitszeit|gleitzeit/i],
  ["Azubi-Projekte", /azubi-?projekt/i],
  ["Sprachkurs", /sprachkurs|deutschkurs/i],
];
export const findBenefits = (t: string) => BENEFITS.filter(([, re]) => re.test(t)).map(([b]) => b);
