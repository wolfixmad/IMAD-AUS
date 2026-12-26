import { existsSync } from "fs";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { gunzipSync, gzipSync } from "zlib";
import { getTableColumns, sql } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { db } from "../db";
import * as s from "../db/schema";

const RESEARCH = { companies: s.companies, listings: s.listings, pdfs: s.pdfs, sourceChecks: s.sourceChecks, researchLogs: s.researchLogs, companyChanges: s.companyChanges };
const PERSONAL = { applications: s.applications, communications: s.communications, personalDocs: s.personalDocs, userState: s.userState };
export const ALL_TABLES = { ...RESEARCH, ...PERSONAL };
export type Dump = { version: 1; createdAt: string; tables: Partial<Record<keyof typeof ALL_TABLES, Record<string, unknown>[]>> };

export async function dump(includePersonal = true): Promise<Dump> {
  const tables: Dump["tables"] = {};
  for (const [name, t] of Object.entries(includePersonal ? ALL_TABLES : RESEARCH))
    tables[name as keyof typeof ALL_TABLES] = (await db.select().from(t as PgTable)) as Record<string, unknown>[];
  return { version: 1, createdAt: new Date().toISOString(), tables };
}

/** Merge a backup into the database: existing rows with the same key are replaced. */
export async function restore(d: Dump) {
  if (d?.version !== 1 || typeof d.tables !== "object") throw new Error("Invalid backup file");
  const counts: Record<string, number> = {};
  await db.transaction(async (tx) => {
    for (const [name, table] of Object.entries(ALL_TABLES)) {
      const rows = d.tables[name as keyof typeof ALL_TABLES];
      if (!Array.isArray(rows) || !rows.length) continue;
      const cols = getTableColumns(table as PgTable);
      const prepared = rows.map((r) =>
        Object.fromEntries(
          Object.entries(cols)
            .filter(([k]) => r[k] !== undefined)
            .map(([k, c]) => [k, c.dataType === "date" && r[k] ? new Date(r[k] as string) : r[k]]),
        ),
      );
      const pk = Object.values(cols).find((c) => c.primary)!;
      const set = Object.fromEntries(Object.entries(cols).filter(([, c]) => !c.primary).map(([k, c]) => [k, sql.raw(`excluded."${c.name}"`)]));
      for (let i = 0; i < prepared.length; i += 100)
        await tx.insert(table as PgTable).values(prepared.slice(i, i + 100)).onConflictDoUpdate({ target: pk, set });
      if (pk.columnType === "PgSerial") {
        const tn = (table as unknown as Record<symbol, string>)[Symbol.for("drizzle:Name")];
        await tx.execute(sql.raw(`select setval(pg_get_serial_sequence('${tn}','id'), (select coalesce(max(id),1) from ${tn}))`));
      }
      counts[name] = rows.length;
    }
  });
  return counts;
}

const SEED = path.join(process.cwd(), "data", "seed.json.gz");

export async function writeSeed() {
  const d = await dump(false);
  // keep the snapshot compact: ad texts of merely "potential" listings are not needed
  await mkdir(path.dirname(SEED), { recursive: true });
  const buf = gzipSync(JSON.stringify(d), { level: 9 });
  await writeFile(SEED, buf);
  return { bytes: buf.length, companies: d.tables.companies?.length };
}

const g = globalThis as typeof globalThis & { __seeding?: Promise<void> };

/** On a fresh database, load the research snapshot that ships with the project. */
export function ensureSeeded() {
  g.__seeding ??= (async () => {
    const r = await db.execute(sql`select count(*)::int as n from companies`);
    if (Number(r.rows[0].n) > 0 || !existsSync(SEED)) return;
    await restore(JSON.parse(gunzipSync(await readFile(SEED)).toString()) as Dump);
  })().catch((e) => {
    g.__seeding = undefined;
    throw e;
  });
  return g.__seeding;
}
