import { createHash } from "crypto";
import { inArray } from "drizzle-orm";
import { db } from "../../db";
import { companies, companyChanges, listings } from "../../db/schema";
import { STATES } from "../constants";
import type { Conflict, EmailRecord, SourceRef } from "../types";
import * as x from "./extract";
import { score } from "./score";
import { CURATED } from "./curated";

export const companyId = (key: string) => "c_" + createHash("sha1").update(key).digest("hex").slice(0, 12);

type Listing = typeof listings.$inferSelect;
type Company = typeof companies.$inferSelect;

export function autoParagraph(products: string[]) {
  if (!products.length) return null;
  const list = products.slice(0, 2).join(" und ");
  return `Besonders interessiert mich Ihr Unternehmen wegen des Bereichs ${list}. In der Ausbildung möchte ich lernen, wie man dafür Bauteile und Baugruppen mit CAD konstruiert und in technischen Zeichnungen fertigungsgerecht darstellt.`;
}

function build(id: string, key: string, ls: Listing[], prev: Company | undefined) {
  const rank = { exact: 0, related: 1, potential: 2 } as Record<string, number>;
  ls = [...ls].sort((a, b) => rank[a.category] - rank[b.category] || (b.startDate ?? "").localeCompare(a.startDate ?? ""));
  const names = ls.map((l) => x.cleanName(l.firm));
  const name = names.sort((a, b) => Number(x.legalFormIn(b)) - Number(x.legalFormIn(a)))[0] ?? prev!.name;
  const main = ls[0];
  const exact = ls.filter((l) => l.category === "exact");
  const relevant = exact.length ? exact : ls.filter((l) => l.category === "related");
  const texts = (relevant.length ? relevant : ls).map((l) => l.description ?? "").filter(Boolean);
  const text = texts.join("\n");
  const web = prev?.web ?? null;
  const now = new Date();
  const today = now.toISOString().slice(0, 10);

  const has2027 = exact.some((l) => l.startDate?.startsWith("2027"));
  const has2028 = exact.some((l) => l.startDate?.startsWith("2028"));
  let classification = has2027
    ? "confirmed_2027"
    : has2028
      ? "confirmed_2028"
      : exact.length
        ? "exact_provider"
        : web?.exactMention
          ? "unknown"
          : ls.some((l) => l.category === "related")
            ? "related"
            : "potential";
  if (classification === "unknown" && web?.exactMention?.year && Number(web.exactMention.year) < 2026) classification = "historical";

  // emails: employer's own ad text (published through BA) + official website
  const emails: EmailRecord[] = [];
  for (const l of relevant.length ? relevant : ls)
    for (const e of x.findEmails(l.description ?? "")) {
      const c = x.emailCategory(e, true);
      if (!emails.some((r) => r.email === e))
        emails.push({ email: e, category: c.category, forAusbildung: c.forAusbildung, purpose: "Bewerbung (Ausbildungsanzeige)", source: l.url, where: `Anzeige: ${l.title}`, checkedAt: l.checkedAt.toISOString().slice(0, 10) });
    }
  for (const w of web?.emails ?? []) {
    const email = x.findEmails(w.email)[0];
    if (email && !emails.some((r) => r.email === email)) emails.push({ ...w, email });
  }
  const rankOf = (e: EmailRecord) => x.emailCategory(e.email, e.purpose.includes("Anzeige")).rank - (e.purpose.includes("Anzeige") ? 0.5 : 0);
  emails.sort((a, b) => rankOf(a) - rankOf(b));
  const best = emails.find((e) => x.emailCategory(e.email, e.purpose.includes("Anzeige")).rank <= 9) ?? null;

  let contact: ReturnType<typeof x.findContact> = null;
  let contactSource: string | null = null;
  const conflicts: Conflict[] = [];
  const contactsSeen = new Map<string, string>();
  for (const l of relevant) {
    const c = x.findContact(l.description ?? "");
    if (!c) continue;
    contactsSeen.set(c.name, l.url);
    if (!contact) [contact, contactSource] = [c, l.url];
  }
  if (contactsSeen.size > 1) conflicts.push({ field: "Ansprechpartner", values: [...contactsSeen].map(([value, source]) => ({ value, source })) });

  // address: ad location street > address printed in ad (same PLZ) > impressum (same PLZ)
  const fromText = x.findAddress(text);
  let street: string | null = null;
  let addressSource: string | null = null;
  let plz = main.plz;
  let city = main.city;
  if (main.street) [street, addressSource] = [main.street, main.url];
  else if (fromText && (!plz || fromText.plz === plz)) {
    [street, plz, city, addressSource] = [fromText.street, fromText.plz, fromText.city, main.url];
  } else if (web?.address && (!plz || web.address.plz === plz)) {
    [street, plz, city, addressSource] = [web.address.street, web.address.plz, web.address.city, web.address.source];
  }
  if (main.street && web?.address && web.address.plz === main.plz && web.address.street.slice(0, 6).toLowerCase() !== main.street.slice(0, 6).toLowerCase())
    conflicts.push({ field: "Straße", values: [{ value: main.street, source: main.url }, { value: web.address.street, source: web.address.source }] });
  const headquarters = web?.address ? `${web.address.street}, ${web.address.plz} ${web.address.city}` : null;

  const adEmails = emails.map((e) => e.email);
  const website = web?.website ?? x.findWebsite(text, adEmails);
  const extUrl = relevant.map((l) => l.externalUrl).find(Boolean) ?? null;
  const portalUrl = extUrl ?? web?.portalUrl ?? null;
  const allText = text + "\n" + (web?.text ?? "");
  const products = x.productsOf(allText);
  const sectors = x.sectorsOf(name + " " + allText + " " + ls.map((l) => l.title).join(" "));
  const skills = x.findSkills(text);
  const cad = x.CAD.filter(([, re]) => re.test(text)).map(([n]) => n);
  const baSchool = relevant.map((l) => l.schoolReq).find(Boolean);
  const schoolReq =
    x.findSchool(text) ?? (baSchool ? baSchool.replace(/_/g, " ").replace("MITTLERE REIFE MITTLERER BILDUNGSABSCHLUSS", "Mittlerer Bildungsabschluss (BA-Angabe)") : null);
  const germanReq = x.findGerman(text);
  const internationalInfo = x.findInternational(text);
  const trainingStart = exact.map((l) => l.startDate).filter((d): d is string => !!d && d >= today).sort()[0] ?? null;
  const applicationMethod = best && portalUrl ? "E-Mail oder Online-Portal" : best ? "E-Mail" : portalUrl ? "Online-Portal" : /per post|schriftlich/i.test(text) ? "Post" : null;
  const kind = x.companyKind(name, ls.some((l) => l.agency));
  const description =
    (web?.description && !/beispiel-seite|lorem ipsum/i.test(web.description) ? web.description : undefined) ??
    text
      .split(/\n+/)
      .map((p) => p.trim())
      .find((p) => p.length > 90 && !/bewerb|deine aufgaben|du /i.test(p))
      ?.slice(0, 500) ??
    null;

  const sources: SourceRef[] = (relevant.length ? relevant : ls)
    .slice(0, 8)
    .map((l) => ({ url: l.url, title: `${l.title}${l.startDate ? ` (Start ${l.startDate})` : ""}`, type: "ba" as const, checkedAt: l.checkedAt.toISOString().slice(0, 10) }));
  for (const p of web?.pages ?? []) sources.push({ url: p, title: "Offizielle Website", type: "official", checkedAt: (prev?.websiteCheckedAt ?? now).toISOString().slice(0, 10) });

  const s = score({
    classification, kind, has2027, has2028, schoolReq, germanReq, internationalInfo, skills, cad,
    email: best?.email ?? null, emailCategory: best?.category ?? null, emailSource: best?.source ?? null,
    portalUrl, contactName: contact?.name ?? null, city, street, website, description, products, trainingStart,
    hasBa: ls.length > 0, hasOfficialSite: !!web?.pages.length, officialExact: !!web?.exactMention,
    lastChecked: now, conflicts: conflicts.length, applicationMethod, salary: x.findSalary(text),
  });

  const state = main.bundesland ? (STATES[main.bundesland] ?? null) : null;
  return {
    id, nameKey: key, name,
    legalName: x.legalFormIn(name) ? name : null,
    kind,
    industry: sectors[0] ?? null,
    sectors, description, products,
    logoUrl: web?.logoUrl ?? null,
    website,
    careerUrl: web?.careerUrl ?? null,
    ausbildungUrl: web?.ausbildungUrl ?? null,
    portalUrl,
    email: best?.email ?? null,
    emailCategory: best?.category ?? null,
    emailSource: best?.source ?? null,
    emailCheckedAt: best?.checkedAt ?? null,
    emails,
    contactName: contact?.name ?? null,
    contactSalutation: contact?.salutation ?? null,
    contactLastName: contact?.last ?? null,
    contactDepartment: /personalabteilung|personalwesen|human resources/i.test(text) ? "Personalabteilung" : /ausbildungsleit/i.test(text) ? "Ausbildungsleitung" : null,
    contactSource,
    phone: x.findPhone(text),
    street, plz, city,
    bundesland: state,
    addressSource, headquarters,
    lat: main.lat, lng: main.lng,
    geoPrecision: main.lat == null ? null : main.street ? "address" : "approximate",
    classification, has2027, has2028, trainingStart,
    deadline: x.findDeadline(text),
    duration: x.findDuration(text),
    schoolReq, germanReq,
    englishReq: x.findEnglish(text),
    internationalInfo,
    visaInfo: x.findVisa(text),
    applicationMethod, cad, skills,
    salary: x.findSalary(text),
    benefits: x.findBenefits(text),
    fitScore: s.fit, fitBreakdown: s.rows,
    confidence: s.confidence, confidenceBreakdown: s.conf,
    priority: s.priority, assessment: s.assessment,
    paragraph: CURATED[key] ?? autoParagraph(products),
    paragraphSource: CURATED[key] ? "curated" : products.length ? "auto" : null,
    sources, conflicts,
    searchText: [name, city, plz, state, ...sectors, ...products, best?.email, contact?.name].filter(Boolean).join(" ").toLowerCase(),
    lastChecked: now,
  };
}

const TRACKED = ["email", "contactName", "street", "classification", "website"] as const;

/** Rebuild company records from their listings + website evidence. */
export async function aggregate(keys: string[]) {
  let created = 0;
  let updated = 0;
  for (let i = 0; i < keys.length; i += 300) {
    const chunk = [...new Set(keys.slice(i, i + 300))];
    const ids = chunk.map(companyId);
    const ls = await db.select().from(listings).where(inArray(listings.companyId, ids));
    const prevs = await db.select().from(companies).where(inArray(companies.id, ids));
    const byId = Map.groupBy(ls, (l) => l.companyId);
    const prevById = new Map(prevs.map((p) => [p.id, p]));
    const rows = [];
    const changes: (typeof companyChanges.$inferInsert)[] = [];
    for (const key of chunk) {
      const id = companyId(key);
      const own = byId.get(id);
      if (!own?.length) continue;
      const prev = prevById.get(id);
      const row = build(id, key, own, prev);
      if (prev) {
        updated++;
        for (const f of TRACKED) if (prev[f] && prev[f] !== row[f]) changes.push({ companyId: id, field: f, oldValue: prev[f], newValue: row[f], source: row.sources[0]?.url });
      } else created++;
      rows.push({ ...row, web: prev?.web ?? null, websiteCheckedAt: prev?.websiteCheckedAt ?? null, websiteStatus: prev?.websiteStatus ?? null, firstSeen: prev?.firstSeen ?? new Date() });
    }
    for (const row of rows) await db.insert(companies).values(row).onConflictDoUpdate({ target: companies.id, set: row });
    if (changes.length) await db.insert(companyChanges).values(changes);
  }
  return { created, updated };
}
