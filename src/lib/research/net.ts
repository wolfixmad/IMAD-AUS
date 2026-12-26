const UA = "Mozilla/5.0 (compatible; AusbildungResearch/1.0; personal job research)";
const BA = "https://rest.arbeitsagentur.de/jobboerse/jobsuche-service";

export function isPublicHttpUrl(u: string): boolean {
  try {
    const x = new URL(u);
    if (!/^https?:$/.test(x.protocol)) return false;
    const h = x.hostname;
    if (!h.includes(".") || h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return false;
    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(h) || h.includes(":")) return false;
    return true;
  } catch {
    return false;
  }
}

export async function fetchSafe(url: string, ms = 9000): Promise<Response | null> {
  if (!isPublicHttpUrl(url)) return null;
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": UA, "Accept-Language": "de-DE,de;q=0.9" },
      signal: AbortSignal.timeout(ms),
      redirect: "follow",
      cache: "no-store",
    });
    return r.ok && isPublicHttpUrl(r.url) ? r : null;
  } catch {
    return null;
  }
}

async function ba<T>(path: string): Promise<T> {
  let last: unknown;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(BA + path, {
        headers: { "X-API-Key": "jobboerse-jobsuche", "User-Agent": UA },
        signal: AbortSignal.timeout(25000),
        cache: "no-store",
      });
      if (r.ok) return (await r.json()) as T;
      last = new Error("BA HTTP " + r.status);
      if (r.status === 404) break;
    } catch (e) {
      last = e;
    }
    await new Promise((res) => setTimeout(res, 700 * (i + 1)));
  }
  throw last;
}

export type BaLocation = {
  adresse?: { plz?: string; ort?: string; region?: string; land?: string; strasse?: string; hausnummer?: string };
  breite?: number;
  laenge?: number;
};
export type BaJob = {
  referenznummer: string;
  firma?: string;
  stellenangebotsTitel?: string;
  hauptberuf?: string;
  eintrittszeitraum?: { von?: string };
  stellenlokationen?: BaLocation[];
  externeURL?: string;
  datumErsteVeroeffentlichung?: string;
  stellenangebotsBeschreibung?: string;
  geforderterBildungsabschluss?: string;
  istPrivateArbeitsvermittlung?: boolean;
  istArbeitnehmerUeberlassung?: boolean;
};

export async function baSearch(query: string, page = 1, size = 100) {
  const d = await ba<{ ergebnisliste?: BaJob[]; maxErgebnisse?: number }>(
    `/pc/v6/jobs?angebotsart=4&size=${size}&page=${page}&was=${encodeURIComponent(query)}`,
  );
  return { jobs: d.ergebnisliste ?? [], total: d.maxErgebnisse ?? 0 };
}

export function baDetail(refnr: string) {
  return ba<BaJob>(`/pc/v4/jobdetails/${Buffer.from(refnr).toString("base64")}`);
}

export const baPublicUrl = (refnr: string) => `https://www.arbeitsagentur.de/jobsuche/jobdetail/${encodeURIComponent(refnr)}`;

export async function pool<T>(items: T[], n: number, fn: (x: T, i: number) => Promise<void>) {
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        try {
          await fn(items[k], k);
        } catch (e) {
          console.error("task failed", (e as Error).message);
        }
      }
    }),
  );
}
