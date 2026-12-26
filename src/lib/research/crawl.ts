import { and, asc, eq, isNull, ne, sql } from "drizzle-orm";
import { extractText, getDocumentProxy } from "unpdf";
import { db } from "../../db";
import { companies, listings, pdfs, researchLogs, sourceChecks } from "../../db/schema";
import type { EmailRecord, WebData } from "../types";
import { aggregate } from "./aggregate";
import * as x from "./extract";
import { fetchSafe, pool } from "./net";

type Page = { url: string; html: string; text: string };

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&auml;/g, "ä").replace(/&ouml;/g, "ö").replace(/&uuml;/g, "ü")
    .replace(/&Auml;/g, "Ä").replace(/&Ouml;/g, "Ö").replace(/&Uuml;/g, "Ü")
    .replace(/&szlig;/g, "ß").replace(/&ndash;|&#8211;/g, "–").replace(/&quot;|&#34;/g, '"').replace(/&#39;|&#x27;|&#8217;/g, "'");

const strip = (h: string) =>
  decode(
    h
      .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<\/(p|div|li|h\d|tr|section)>|<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n");

async function get(url: string): Promise<Page | null> {
  const r = await fetchSafe(url);
  if (!r || !(r.headers.get("content-type") ?? "").includes("html")) return null;
  try {
    const html = (await r.text()).slice(0, 900_000);
    return { url: r.url, html, text: strip(html) };
  } catch {
    return null;
  }
}

function links(p: Page) {
  const out: { url: string; label: string }[] = [];
  for (const m of p.html.matchAll(/<a\b[^>]*?href=["']([^"'#]+)["'][^>]*>([\s\S]{0,200}?)<\/a>/gi)) {
    try {
      const u = new URL(decode(m[1]), p.url);
      if (/^https?:$/.test(u.protocol)) out.push({ url: u.href, label: strip(m[2]).trim() });
    } catch {
      /* ignore */
    }
  }
  return out;
}

const root = (h: string) => h.split(".").slice(-2).join(".");

function identityMatches(name: string, pages: Page[]) {
  const tokens = x.nameKey(name).split(" ").filter((t) => t.length > 2);
  if (!tokens.length) return false;
  const all = pages.map((p) => p.text).join(" ").toLowerCase().replace(/[^a-z0-9äöüß]+/g, " ");
  return all.includes(tokens.slice(0, 3).join(" ")) || tokens.every((t) => all.includes(t));
}

function logoOf(p: Page): string | undefined {
  const cands = [
    p.html.match(/<img\b[^>]*?(?:class|id|alt)=["'][^"']*logo[^"']*["'][^>]*?\ssrc=["']([^"']+)["']/i)?.[1],
    p.html.match(/<img\b[^>]*?\ssrc=["']([^"']*logo[^"']*\.(?:svg|png|webp|jpg)[^"']*)["']/i)?.[1],
    p.html.match(/<link\b[^>]*rel=["']apple-touch-icon[^"']*["'][^>]*href=["']([^"']+)["']/i)?.[1],
    p.html.match(/<link\b[^>]*rel=["'](?:shortcut )?icon["'][^>]*href=["']([^"']+)["']/i)?.[1],
  ];
  for (const c of cands) {
    if (!c || c.startsWith("data:") || /partner|award|siegel|footer|ihk|kununu|facebook/i.test(c)) continue;
    try {
      return new URL(decode(c), p.url).href;
    } catch {
      /* ignore */
    }
  }
}

async function readPdf(companyId: string, publisher: string, url: string, title: string, foundOn: string) {
  const r = await fetchSafe(url, 15000);
  if (!r) {
    await db.insert(sourceChecks).values({ url, companyId, ok: false, note: "PDF nicht abrufbar" }).onConflictDoNothing();
    return;
  }
  const buf = new Uint8Array(await r.arrayBuffer());
  if (buf.length > 9_000_000 || buf[0] !== 0x25) return;
  const doc = await getDocumentProxy(buf);
  if (doc.numPages > 60) return;
  const { text } = await extractText(doc, { mergePages: false });
  const pages = (text as string[]).map((t) => t.replace(/\u0000/g, "").slice(0, 8000));
  const all = pages.join("\n");
  const scanned = all.trim().length < 40;
  if (!scanned && !/ausbildung|azubi|auszubildende/i.test(all)) return;
  const ex: Record<string, string | string[]> = {};
  const put = (k: string, v: string | string[] | null | undefined) => v && v.length && (ex[k] = v);
  put("Beruf", [...new Set(all.match(/Technische[r\/]{0,3}\s?Produktdesigner\w*/gi) ?? [])].slice(0, 3));
  put("Fachrichtung", /maschinen-?\s*und\s*anlagen\s*-?\s*konstruktion/i.test(all) ? "Maschinen- und Anlagenkonstruktion" : null);
  put("Jahr", [...new Set(all.match(/\b202[4-9]\b/g) ?? [])]);
  put("E-Mail", x.findEmails(all).slice(0, 5));
  put("Telefon", x.findPhone(all));
  put("Ansprechpartner", x.findContact(all)?.name);
  put("Vergütung", x.findSalary(all));
  put("Bewerbungsfrist", x.findDeadline(all));
  put("Anforderungen", x.findSchool(all));
  put("Relevante Seiten", pages.map((t, i) => (/Produktdesigner/i.test(t) ? String(i + 1) : "")).filter(Boolean));
  await db
    .insert(pdfs)
    .values({ companyId, url, title: title.slice(0, 200), publisher, foundOn, pageCount: pages.length, pages, extracted: ex, status: scanned ? "Scan – OCR nötig" : "Text extrahiert" })
    .onConflictDoNothing();
}

/** Visit a company's website (home, career, Ausbildung, Impressum) and collect literal evidence. */
export async function crawlCompany(c: typeof companies.$inferSelect): Promise<"ok" | "failed" | "no-site"> {
  const guesses: string[] = [];
  if (!c.website) {
    const t = x.nameKey(c.name).replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").split(" ");
    for (const s of new Set([t.join("-"), t.join(""), t[0]?.length > 4 ? t[0] : ""])) if (s.length > 3) guesses.push(`https://www.${s}.de`);
  }
  // the employer's own career/ATS link from the BA listing often reveals the domain
  const ext = await db.select({ u: listings.externalUrl }).from(listings).where(eq(listings.companyId, c.id));
  const domains = ext.flatMap(({ u }) => {
    try {
      const h = new URL(u!).hostname;
      return x.isPortalHost(h) ? [] : ["https://www." + root(h)];
    } catch {
      return [];
    }
  });
  let home: Page | null = null;
  const nameTokens = x.nameKey(c.name).split(" ").filter((t) => t.length > 3);
  for (const u of c.website ? [c.website, c.website.replace("//www.", "//")] : [...new Set([...domains, ...guesses])]) {
    home = await get(u);
    // without a published website, only accept a candidate that actually names the company
    if (home && !c.website && !nameTokens.some((t) => home!.text.toLowerCase().includes(t))) home = null;
    if (home) break;
  }
  const fail = async (status: "failed" | "no-site", note: string) => {
    if (c.website) await db.insert(sourceChecks).values({ url: c.website, companyId: c.id, ok: false, note }).onConflictDoNothing();
    await db.update(companies).set({ websiteCheckedAt: new Date(), websiteStatus: note }).where(eq(companies.id, c.id));
    return status;
  };
  if (!home) return fail(c.website ? "failed" : "no-site", c.website ? "Website nicht erreichbar" : "Keine Website ermittelt");

  const host = new URL(home.url).hostname.replace(/^www\./, "");
  const same = (u: string) => root(new URL(u).hostname) === root(host);
  const pages: Page[] = [home];
  const seen = new Set([home.url]);
  const prio = (l: { url: string; label: string }) => {
    const s = (l.url + " " + l.label).toLowerCase();
    if (/produktdesigner/.test(s)) return 0;
    if (/ausbildung|azubi/.test(s)) return 1;
    if (/impressum/.test(s)) return 2;
    if (/karriere|career|jobs/.test(s)) return 3;
    if (/kontakt/.test(s)) return 4;
    if (/unternehmen|produkte|ueber-uns|über uns/.test(s)) return 5;
    return 99;
  };
  const queue = links(home).filter((l) => prio(l) < 99 && same(l.url) && !/\.(pdf|jpg|png|zip)(\?|$)/i.test(l.url));
  const pdfLinks = new Map<string, { title: string; on: string }>();
  const collectPdf = (p: Page) => {
    for (const l of links(p))
      if (/\.pdf(\?|$)/i.test(l.url) && /ausbild|azubi|karriere|beruf|produktdesign|stellen|lehrstell/i.test(l.url + l.label))
        pdfLinks.set(l.url, { title: l.label || decodeURIComponent(l.url.split("/").pop()!.split("?")[0]), on: p.url });
  };
  collectPdf(home);
  while (queue.length && pages.length < 7) {
    queue.sort((a, b) => prio(a) - prio(b));
    const l = queue.shift()!;
    if (seen.has(l.url) || pages.filter((p) => prio({ url: p.url, label: "" }) === prio(l)).length >= 2) continue;
    seen.add(l.url);
    const p = await get(l.url);
    if (!p) continue;
    pages.push(p);
    collectPdf(p);
    if (prio(l) <= 3) queue.push(...links(p).filter((n) => prio(n) <= 1 && same(n.url) && !/\.pdf/i.test(n.url)));
  }
  if (!identityMatches(c.name, pages)) return fail("failed", "Identität nicht bestätigt (Firmenname nicht auf der Seite)");

  const today = new Date().toISOString().slice(0, 10);
  const emails: EmailRecord[] = [];
  for (const p of pages) {
    const mailto = [...p.html.matchAll(/mailto:([^"'?>\s]+)/gi)].map((m) => {
      try {
        return decodeURIComponent(decode(m[1]));
      } catch {
        return m[1];
      }
    });
    for (const e of x.findEmails(mailto.join(" ") + " " + p.text)) {
      if (root(e.split("@")[1]) !== root(host) || emails.some((r) => r.email === e)) continue;
      const cat = x.emailCategory(e, false);
      emails.push({ email: e, category: cat.category, forAusbildung: cat.forAusbildung, purpose: "Offizielle Website", source: p.url, where: new URL(p.url).pathname, checkedAt: today });
    }
  }
  const find = (re: RegExp) => pages.slice(1).find((p) => re.test(p.url))?.url;
  const imp = pages.find((p) => /impressum/i.test(p.url));
  const addr = imp ? x.findAddress(imp.text) : null;
  const meta =
    home.html.match(/<meta\s+(?:name|property)=["'](?:og:)?description["']\s+content=["']([^"']{40,500})["']/i)?.[1] ??
    home.html.match(/<meta\s+content=["']([^"']{40,500})["']\s+(?:name|property)=["'](?:og:)?description["']/i)?.[1];
  const exactPage = pages.find((p) => /Produktdesigner/i.test(p.text) && /maschinen-?\s*(und|&)\s*anlagen\s*-?\s*konstruktion/i.test(p.text));
  let exactMention: WebData["exactMention"];
  if (exactPage) {
    const i = exactPage.text.search(/Produktdesigner/i);
    const snippet = exactPage.text.slice(Math.max(0, i - 100), i + 200).replace(/\s+/g, " ").trim();
    exactMention = { url: exactPage.url, snippet, year: snippet.match(/\b20(2\d)\b/)?.[0] };
  }
  const portal = pages.flatMap(links).find((l) => /softgarden|personio|concludis|rexx-|d-?vinci|onlyfy|successfactors|myworkday|umantis|recruitee/i.test(l.url));
  const web: WebData = {
    website: home.url.split("?")[0],
    logoUrl: logoOf(home),
    careerUrl: find(/karriere|career|jobs/i),
    ausbildungUrl: find(/ausbildung|azubi/i),
    portalUrl: portal?.url,
    description: meta && !/beispiel-seite|lorem ipsum/i.test(meta) ? decode(meta).trim() : undefined,
    emails: emails.slice(0, 12),
    address: addr && imp ? { ...addr, source: imp.url } : undefined,
    exactMention,
    text: [meta ? decode(meta) : "", home.text.slice(0, 2500)].join("\n"),
    pages: pages.map((p) => p.url),
  };
  await db.update(companies).set({ web, websiteCheckedAt: new Date(), websiteStatus: "ok" }).where(eq(companies.id, c.id));
  for (const [url, info] of [...pdfLinks].slice(0, 3)) {
    try {
      await readPdf(c.id, c.name, url, info.title, info.on);
    } catch (e) {
      await db.insert(sourceChecks).values({ url, companyId: c.id, ok: false, note: "PDF: " + (e as Error).message.slice(0, 100) }).onConflictDoNothing();
    }
  }
  await aggregate([c.nameKey]);
  return "ok";
}

/** Crawl the next unchecked companies, most relevant first. */
export async function crawlBatch(limit: number, state?: string, concurrency = 8) {
  const rank = sql`case ${companies.classification} when 'confirmed_2027' then 0 when 'confirmed_2028' then 0 when 'exact_provider' then 1 when 'related' then 2 else 3 end`;
  const batch = await db
    .select()
    .from(companies)
    .where(and(isNull(companies.websiteCheckedAt), ne(companies.kind, "agency"), state ? eq(companies.bundesland, state) : undefined))
    .orderBy(rank, asc(sql`(${companies.website} is null)`), asc(companies.id))
    .limit(limit);
  let ok = 0;
  let failed = 0;
  await pool(batch, concurrency, async (c) => {
    const r = await Promise.race([crawlCompany(c), new Promise<"failed">((res) => setTimeout(() => res("failed"), 75_000))]);
    if (r === "ok") ok++;
    else failed++;
    if ((ok + failed) % 100 === 0) console.log("crawled", ok, "failed", failed);
  });
  await db.insert(researchLogs).values({ type: "Website-Recherche", query: state ?? "Deutschland", source: "Offizielle Firmenwebsites", found: batch.length, updated: ok, failed });
  return { checked: batch.length, ok, failed };
}
