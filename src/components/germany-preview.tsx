import { readFileSync } from "fs";
import path from "path";
import Link from "next/link";

type Feature = { properties: { name: string }; geometry: { type: "Polygon" | "MultiPolygon"; coordinates: number[][][] | number[][][][] } };
let cache: { name: string; d: string }[] | null = null;

function shapes() {
  if (cache) return cache;
  const geo = JSON.parse(readFileSync(path.join(process.cwd(), "public/geo/states.json"), "utf8")) as { features: Feature[] };
  const px = (lng: number) => ((lng - 5.8) * 62).toFixed(1);
  const py = (lat: number) => ((55.1 - lat) * 100).toFixed(1);
  cache = geo.features.map((f) => {
    const polys = (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates) as number[][][][];
    const d = polys.map((p) => p.map((ring) => "M" + ring.map(([x, y]) => `${px(x)},${py(y)}`).join("L") + "Z").join("")).join("");
    return { name: f.properties.name, d };
  });
  return cache;
}

export function GermanyPreview({ data }: { data: { state: string; total: number; exact: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.exact));
  return (
    <svg viewBox="0 0 580 790" className="mx-auto h-auto max-h-[420px] w-full" role="img" aria-label="خريطة ألمانيا حسب عدد المكوّنين">
      {shapes().map((s) => {
        const v = data.find((d) => d.state === s.name);
        return (
          <Link key={s.name} href={`/companies?class=exact&state=${encodeURIComponent(s.name)}`}>
            <path d={s.d} fill="#2d55d9" fillOpacity={0.1 + 0.85 * ((v?.exact ?? 0) / max)} stroke="#fff" strokeWidth={2} className="transition hover:opacity-70">
              <title>{`${s.name}: ${v?.exact ?? 0} Exact / ${v?.total ?? 0} Firmen`}</title>
            </path>
          </Link>
        );
      })}
    </svg>
  );
}
