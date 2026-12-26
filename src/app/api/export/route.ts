import ExcelJS from "exceljs";
import { desc, eq, inArray, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { applications, companies } from "@/db/schema";
import { dump, ensureSeeded } from "@/lib/backup";
import { stateCoverage, where, type Filters } from "@/lib/queries";

export const dynamic = "force-dynamic";

type Table = Record<string, unknown>[];

// neutralise spreadsheet formula injection from third-party text
const safe = (v: unknown) => {
  const s = Array.isArray(v) ? v.join(" | ") : v instanceof Date ? v.toISOString().slice(0, 10) : v == null ? "" : v;
  return typeof s === "string" && /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
};

export async function GET(req: Request) {
  await ensureSeeded();
  const url = new URL(req.url);
  const f = Object.fromEntries(url.searchParams) as Filters;
  const type = f.type ?? "companies";
  const format = f.format ?? "xlsx";
  const stamp = new Date().toISOString().slice(0, 10);
  const file = (name: string) => ({ "Content-Disposition": `attachment; filename="${name}-${stamp}.${format}"` });

  if (type === "backup") {
    return new Response(JSON.stringify(await dump(true)), { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="ausbildung-backup-${stamp}.json"` } });
  }

  let rows: Table = [];
  if (type === "applications") {
    const r = await db.select({ a: applications, name: companies.name, city: companies.city }).from(applications).innerJoin(companies, eq(companies.id, applications.companyId));
    rows = r.map(({ a, name, city }) => ({ "Company Name": name, "Application Email": a.email, City: city, ...a, email: undefined }));
  } else if (type === "report") {
    rows = await stateCoverage();
  } else {
    const ids = url.searchParams.getAll("id");
    const cond = ids.length ? inArray(companies.id, ids) : type === "emails" ? where({ ...f, email: f.email ?? "yes" }) : where(f);
    const r = await db
      .select({ c: companies, a: applications })
      .from(companies)
      .leftJoin(applications, eq(applications.companyId, companies.id))
      .where(type === "emails" && !cond ? isNotNull(companies.email) : cond)
      .orderBy(desc(companies.fitScore));
    rows = r.map(({ c, a }) =>
      type === "emails"
        ? { "Company Name": c.name, "Application Email": c.email, Category: c.emailCategory, Source: c.emailSource, Checked: c.emailCheckedAt, City: c.city, Classification: c.classification }
        : {
            "Company Name": c.name, "Application Email": c.email, ID: c.id, Classification: c.classification, Priority: c.priority, "Fit Score": c.fitScore,
            Confidence: c.confidence, Street: c.street, PLZ: c.plz, City: c.city, Bundesland: c.bundesland, Contact: c.contactName, Phone: c.phone,
            Website: c.website, Career: c.careerUrl, Portal: c.portalUrl, Industry: c.industry, Products: c.products, "Start": c.trainingStart,
            School: c.schoolReq, German: c.germanReq, International: c.internationalInfo, CAD: c.cad, Salary: c.salary, "Email source": c.emailSource,
            Sources: c.sources.map((s) => s.url), "Last checked": c.lastChecked, Status: a?.status ?? "Nicht beworben", Anschreiben: c.paragraph,
          },
    );
  }

  if (format === "json") return new Response(JSON.stringify(rows, null, 2), { headers: { "Content-Type": "application/json", ...file(type) } });
  const keys = rows.length ? Object.keys(rows[0]).filter((k) => rows.some((r) => r[k] !== undefined)) : ["Company Name", "Application Email"];
  if (format === "csv") {
    const q = (v: unknown) => `"${String(safe(v)).replace(/"/g, '""')}"`;
    const csv = "\ufeff" + [keys.map(q).join(";"), ...rows.map((r) => keys.map((k) => q(r[k])).join(";"))].join("\r\n");
    return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", ...file(type) } });
  }
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(type, { views: [{ state: "frozen", ySplit: 1, xSplit: 1 }] });
  ws.columns = keys.map((k) => ({ header: k, key: k, width: /name|email|website|source|anschreiben/i.test(k) ? 38 : 18 }));
  ws.addRows(rows.map((r) => Object.fromEntries(keys.map((k) => [k, safe(r[k])]))));
  ws.getRow(1).font = { bold: true };
  return new Response(new Uint8Array(await wb.xlsx.writeBuffer()), {
    headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ...file(type) },
  });
}
