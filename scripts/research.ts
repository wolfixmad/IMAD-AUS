import "dotenv/config";

async function main() {
  const step = process.argv[2];
  const h = await import("../src/lib/research/harvest");
  const c = await import("../src/lib/research/crawl");
  if (step === "exact") for (const q of h.EXACT_QUERIES) console.log(q, JSON.stringify(await h.harvestQuery(q, false)));
  if (step === "potential") for (const q of h.POTENTIAL_QUERIES) console.log(q, JSON.stringify(await h.harvestQuery(q, true, 15)));
  if (step === "crawl") console.log(await c.crawlBatch(Number(process.argv[3] ?? 500), undefined, 24));
  if (step === "reaggregate") {
    const { db } = await import("../src/db");
    const { companies } = await import("../src/db/schema");
    const { aggregate } = await import("../src/lib/research/aggregate");
    const keys = (await db.select({ k: companies.nameKey }).from(companies)).map((r) => r.k);
    console.log(await aggregate(keys));
  }
  if (step === "export") console.log(await (await import("../src/lib/backup")).writeSeed());
  process.exit(0);
}
main();
