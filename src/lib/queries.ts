import { and, asc, desc, eq, ilike, inArray, isNotNull, ne, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { applications, companies } from "@/db/schema";

export type Filters = Record<string, string | undefined>;

export const EXACT_CLASSES = ["confirmed_2027", "confirmed_2028", "exact_provider"];

export function where(f: Filters): SQL | undefined {
  const c: (SQL | undefined)[] = [];
  if (f.q) c.push(ilike(companies.searchText, `%${f.q.toLowerCase().replace(/[%_\\]/g, "\\$&")}%`));
  if (f.state) c.push(eq(companies.bundesland, f.state));
  if (f.city) c.push(ilike(companies.city, f.city + "%"));
  if (f.industry) c.push(sql`${companies.sectors} ? ${f.industry}`);
  if (f.class === "exact") c.push(inArray(companies.classification, EXACT_CLASSES));
  else if (f.class) c.push(eq(companies.classification, f.class));
  if (f.year === "2027") c.push(eq(companies.has2027, true));
  if (f.year === "2028") c.push(eq(companies.has2028, true));
  if (f.vacancy === "yes") c.push(sql`(${companies.has2027} or ${companies.has2028})`);
  if (f.vacancy === "no") c.push(sql`not (${companies.has2027} or ${companies.has2028})`);
  if (f.priority) c.push(eq(companies.priority, f.priority));
  if (f.email === "yes") c.push(isNotNull(companies.email));
  if (f.email === "specific") c.push(sql`${companies.emailCategory} is not null and ${companies.emailCategory} not in ('Allgemeiner Kontakt','Sonstige Firmenadresse')`);
  if (f.applied === "yes") c.push(sql`coalesce(${applications.confirmedSent}, false)`);
  if (f.applied === "no") c.push(sql`not coalesce(${applications.confirmedSent}, false)`);
  if (f.kind !== "all") c.push(ne(companies.kind, "agency"));
  return and(...c);
}

export const ORDERS: Record<string, [string, SQL[]]> = {
  fit: ["Fit Score", [desc(companies.fitScore), desc(companies.confidence), asc(companies.name)]],
  priority: ["Priority", [asc(companies.priority), desc(companies.fitScore), asc(companies.name)]],
  name: ["الاسم", [asc(companies.name)]],
  city: ["المدينة", [asc(companies.city), asc(companies.name)]],
  confidence: ["Evidence", [desc(companies.confidence), desc(companies.fitScore)]],
  new: ["الأحدث", [desc(companies.firstSeen), asc(companies.name)]],
};

const listCols = {
  id: companies.id, name: companies.name, email: companies.email, emailCategory: companies.emailCategory, emailSource: companies.emailSource,
  portalUrl: companies.portalUrl, logoUrl: companies.logoUrl, city: companies.city, bundesland: companies.bundesland, industry: companies.industry,
  classification: companies.classification, fitScore: companies.fitScore, confidence: companies.confidence, priority: companies.priority,
  kind: companies.kind, trainingStart: companies.trainingStart, contactName: companies.contactName, lastChecked: companies.lastChecked,
  has2027: companies.has2027, has2028: companies.has2028,
  status: applications.status, sent: applications.confirmedSent,
};
export type CompanyRow = Awaited<ReturnType<typeof listCompanies>>["rows"][number];

export async function listCompanies(f: Filters, pageSize = 30) {
  const page = Math.max(1, Math.floor(Number(f.page)) || 1);
  const w = where(f);
  const join = eq(applications.companyId, companies.id);
  const [rows, [{ n }]] = await Promise.all([
    db.select(listCols).from(companies).leftJoin(applications, join).where(w).orderBy(...(ORDERS[f.sort ?? ""] ?? ORDERS.fit)[1]).limit(pageSize).offset((page - 1) * pageSize),
    db.select({ n: sql<number>`count(*)::int` }).from(companies).leftJoin(applications, join).where(w),
  ]);
  return { rows, total: n, page, pages: Math.ceil(n / pageSize) };
}

export async function counts() {
  const r = await db.execute(sql`
    select count(*) filter (where kind <> 'agency')::int total,
      count(*) filter (where classification in ('confirmed_2027','confirmed_2028','exact_provider') and kind='company')::int exact,
      count(*) filter (where has_2027 and kind='company')::int y2027,
      count(*) filter (where has_2028 and kind='company')::int y2028,
      count(*) filter (where classification='exact_provider')::int novacancy,
      count(email)::int emails,
      count(*) filter (where email is not null and email_category not in ('Allgemeiner Kontakt','Sonstige Firmenadresse'))::int specific,
      count(contact_name)::int contacts,
      count(*) filter (where priority='A')::int prio_a,
      count(website_checked_at)::int crawled,
      count(*) filter (where website_status='ok')::int verified_sites,
      count(logo_url)::int logos,
      max(last_checked) last
    from companies`);
  const a = await db.execute(sql`
    select count(*) filter (where confirmed_sent)::int sent,
      count(*) filter (where status in ('Beworben','Warte auf Antwort','Nachfassen erforderlich'))::int waiting from applications`);
  return { ...r.rows[0], ...a.rows[0] } as unknown as Record<"total" | "exact" | "y2027" | "y2028" | "novacancy" | "emails" | "specific" | "contacts" | "prio_a" | "crawled" | "verified_sites" | "logos" | "sent" | "waiting", number> & { last: string | null };
}

export async function stateCoverage() {
  const r = await db.execute(sql`
    select bundesland state, count(*)::int total, count(distinct city)::int cities,
      count(*) filter (where classification in ('confirmed_2027','confirmed_2028','exact_provider'))::int exact,
      count(*) filter (where has_2027 or has_2028)::int open,
      count(email)::int emails,
      count(website_checked_at)::int crawled,
      count(*) filter (where website_status='ok')::int verified,
      count(*) filter (where website_checked_at is null)::int pending,
      max(last_checked) last
    from companies where bundesland is not null and kind <> 'agency' group by 1 order by total desc`);
  return r.rows as { state: string; total: number; cities: number; exact: number; open: number; emails: number; crawled: number; verified: number; pending: number; last: string }[];
}
