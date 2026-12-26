import { eq, isNotNull, ne, and } from "drizzle-orm";
import { db } from "@/db";
import { applications, companies } from "@/db/schema";
import { ensureSeeded } from "@/lib/backup";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const rows = await db
    .select({
      id: companies.id, n: companies.name, c: companies.city, s: companies.bundesland, i: companies.sectors, k: companies.classification,
      y7: companies.has2027, y8: companies.has2028, p: companies.priority, a: applications.confirmedSent,
      lat: companies.lat, lng: companies.lng, g: companies.geoPrecision, hq: companies.headquarters,
    })
    .from(companies)
    .leftJoin(applications, eq(applications.companyId, companies.id))
    .where(and(isNotNull(companies.lat), isNotNull(companies.lng), ne(companies.kind, "agency")));
  return Response.json(rows);
}
