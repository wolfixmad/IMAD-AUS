import { inArray } from "drizzle-orm";
import { db } from "../../db";
import { listings, researchLogs } from "../../db/schema";
import { aggregate, companyId } from "./aggregate";
import { nameKey } from "./extract";
import { baDetail, baPublicUrl, baSearch, pool, type BaJob } from "./net";

export const EXACT_QUERIES = [
  "Technischer Produktdesigner",
  "Technische Produktdesignerin Maschinen- und Anlagenkonstruktion",
  "Technischer Produktdesigner Maschinenbau",
  "Technischer Produktdesigner 2028",
  "Produktdesigner Konstruktion",
  "Technische Produktentwicklung",
  "Technischer Zeichner",
  "Technischer Systemplaner",
  "Ausbildung CAD Konstruktion",
];
export const POTENTIAL_QUERIES = [
  "Industriemechaniker", "Zerspanungsmechaniker", "Konstruktionsmechaniker", "Werkzeugmechaniker", "Mechatroniker",
  "Maschinenbau", "Sondermaschinenbau", "Anlagenbau", "Werkzeugmaschinen", "Verpackungsmaschinen", "Fördertechnik",
  "Automatisierungstechnik", "Apparatebau", "Pumpen Armaturen", "Fahrzeugbau", "Landmaschinen", "Luftfahrttechnik",
  "Schiffbau", "Medizintechnik",
];

const INDUSTRIAL = /maschin|anlagen|technik|technolog|werke?\b|metall|stahl|engineering|systems|fahrzeug|aerospace|antrieb|pumpen|apparate|förder|automat|werft|getriebe|hydraulik|guss|press|tool|kran|press|industr/i;

export function categoryOf(j: BaJob): "exact" | "related" | "potential" {
  const h = j.hauptberuf ?? "";
  if (/Produktdesigner.*Maschinen- und Anlagenkonstruktion/i.test(h)) return "exact";
  if (/Produktdesigner|Systemplaner|Technische\/r Modellbauer/i.test(h)) return "related";
  return "potential";
}

type Row = typeof listings.$inferInsert;

function toRow(j: BaJob, category: string): Row | null {
  const loc = j.stellenlokationen?.[0];
  const firm = j.firma?.trim();
  if (!firm || !loc?.adresse || (loc.adresse.land && loc.adresse.land !== "DEUTSCHLAND")) return null;
  const a = loc.adresse;
  const key = nameKey(firm);
  if (!key) return null;
  const street = a.strasse ? `${a.strasse} ${a.hausnummer ?? ""}`.trim() : null;
  return {
    refnr: j.referenznummer,
    companyId: companyId(key),
    firm,
    agency: !!(j.istPrivateArbeitsvermittlung || j.istArbeitnehmerUeberlassung),
    title: j.stellenangebotsTitel ?? j.hauptberuf ?? "Ausbildung",
    occupation: j.hauptberuf ?? "",
    category,
    startDate: j.eintrittszeitraum?.von ?? null,
    street,
    plz: a.plz ?? null,
    city: a.ort?.split(",")[0] ?? null,
    bundesland: a.region ?? null,
    lat: loc.breite ?? null,
    lng: loc.laenge ?? null,
    url: baPublicUrl(j.referenznummer),
    externalUrl: j.externeURL ?? null,
    publishedAt: j.datumErsteVeroeffentlichung ?? null,
    description: j.stellenangebotsBeschreibung ?? null,
    schoolReq: j.geforderterBildungsabschluss ?? null,
    detailChecked: false,
    checkedAt: new Date(),
  };
}

async function save(rows: Row[]) {
  for (let i = 0; i < rows.length; i += 200) {
    for (const r of rows.slice(i, i + 200)) {
      const set: Partial<Row> = { checkedAt: r.checkedAt, startDate: r.startDate, title: r.title };
      if (r.detailChecked) Object.assign(set, r);
      await db.insert(listings).values(r).onConflictDoUpdate({ target: listings.refnr, set });
    }
  }
}

/** Run one BA query (all pages up to maxPages), store listings and rebuild companies. */
export async function harvestQuery(query: string, potential: boolean, maxPages = 12, detailLimit = 5000) {
  const jobs: BaJob[] = [];
  let failed = 0;
  for (let p = 1; p <= maxPages; p++) {
    try {
      const r = await baSearch(query, p);
      jobs.push(...r.jobs);
      if (p * 100 >= r.total || !r.jobs.length) break;
    } catch {
      failed++;
      break;
    }
  }
  const picked = new Map<string, Row>();
  for (const j of jobs) {
    const cat = categoryOf(j);
    if (cat === "potential" && (!potential || !INDUSTRIAL.test(j.firma ?? ""))) continue;
    const row = toRow(j, cat);
    if (row) picked.set(row.refnr, row);
  }
  const rows = [...picked.values()];
  const known = rows.length
    ? await db.select({ refnr: listings.refnr, done: listings.detailChecked }).from(listings).where(inArray(listings.refnr, rows.map((r) => r.refnr)))
    : [];
  const knownMap = new Map(known.map((k) => [k.refnr, k.done]));
  const need = rows.filter((r) => r.category !== "potential" && !knownMap.get(r.refnr)).slice(0, detailLimit);
  await pool(need, 10, async (r) => {
    try {
      const d = await baDetail(r.refnr);
      r.description = d.stellenangebotsBeschreibung ?? null;
      r.schoolReq = d.geforderterBildungsabschluss ?? null;
      r.externalUrl = d.externeURL ?? r.externalUrl;
      const loc = d.stellenlokationen?.[0]?.adresse;
      if (loc?.strasse) r.street = `${loc.strasse} ${loc.hausnummer ?? ""}`.trim();
      r.detailChecked = true;
    } catch {
      failed++;
    }
  });
  await save(rows);
  const keys = [...new Set(rows.map((r) => nameKey(r.firm)))];
  const res = keys.length ? await aggregate(keys) : { created: 0, updated: 0 };
  const merged = new Set(rows.map((r) => r.firm)).size - keys.length;
  await db.insert(researchLogs).values({ type: potential ? "BA · Potential" : "BA · Beruf", query, source: "Bundesagentur für Arbeit – Jobsuche", found: jobs.length, ...res, merged, failed });
  return { found: jobs.length, kept: rows.length, ...res, failed };
}
