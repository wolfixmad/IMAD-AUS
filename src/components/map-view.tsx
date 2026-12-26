"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type * as LeafletNS from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import { CLASSIFICATIONS, SECTORS, STATE_LIST } from "@/lib/constants";

type P = { id: string; n: string; c: string; s: string; i: string[]; k: string; y7: boolean; y8: boolean; p: string; a: boolean | null; lat: number; lng: number; g: string; hq: string | null };

const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const EXACT = ["confirmed_2027", "confirmed_2028", "exact_provider"];
const color = (p: P) => (p.a ? "#0f7a55" : p.y7 || p.y8 ? "#2d55d9" : EXACT.includes(p.k) ? "#0b1325" : "#98a2b3");

export function MapView() {
  const el = useRef<HTMLDivElement>(null);
  const lib = useRef<{ L: typeof LeafletNS; map: LeafletNS.Map; group: LeafletNS.MarkerClusterGroup } | null>(null);
  const [points, setPoints] = useState<P[] | null>(null);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  const [f, setF] = useState({ state: "", city: "", industry: "", k: "exact", year: "", vacancy: "", priority: "", applied: "" });

  useEffect(() => {
    let dead = false;
    fetch("/api/map").then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => !dead && setPoints(d)).catch(() => !dead && setError(true));
    (async () => {
      const L = (await import("leaflet")).default;
      (window as unknown as { L: unknown }).L = L;
      await import("leaflet.markercluster");
      if (dead || !el.current || lib.current) return;
      const map = L.map(el.current, { center: [51.2, 10.3], zoom: 6, minZoom: 5 });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap contributors", className: "tiles-soft", referrerPolicy: "strict-origin-when-cross-origin" }).addTo(map);
      const geo = await fetch("/geo/states.json").then((r) => r.json());
      if (dead) return;
      L.geoJSON(geo, { style: { color: "#2d55d9", weight: 1, fillOpacity: 0.02 }, interactive: false }).addTo(map);
      const group = L.markerClusterGroup({
        chunkedLoading: true,
        maxClusterRadius: 48,
        iconCreateFunction: (c) => L.divIcon({ html: String(c.getChildCount()), className: "cluster", iconSize: [36, 36] }),
      });
      map.addLayer(group);
      lib.current = { L, map, group };
      setReady(true);
    })().catch(() => setError(true));
    return () => {
      dead = true;
      lib.current?.map.remove();
      lib.current = null;
    };
  }, []);

  const shown = useMemo(
    () =>
      (points ?? []).filter(
        (p) =>
          (!f.state || p.s === f.state) &&
          (!f.city || p.c?.toLowerCase().startsWith(f.city.toLowerCase())) &&
          (!f.industry || p.i.includes(f.industry)) &&
          (!f.k || (f.k === "exact" ? EXACT.includes(p.k) : p.k === f.k)) &&
          (!f.year || (f.year === "2027" ? p.y7 : p.y8)) &&
          (!f.vacancy || (f.vacancy === "yes") === (p.y7 || p.y8)) &&
          (!f.priority || p.p === f.priority) &&
          (!f.applied || (f.applied === "yes") === !!p.a),
      ),
    [points, f],
  );

  useEffect(() => {
    if (!ready || !lib.current) return;
    const { L, group, map } = lib.current;
    group.clearLayers();
    // several firms in one town share the BA town centroid → spread them slightly
    const seen = new Map<string, number>();
    group.addLayers(
      shown.map((p) => {
        const key = p.lat.toFixed(4) + p.lng.toFixed(4);
        const n = seen.get(key) ?? 0;
        seen.set(key, n + 1);
        const r = n ? 0.0009 * Math.sqrt(n) : 0;
        const m = L.circleMarker([p.lat + r * Math.sin(n * 2.4), p.lng + r * Math.cos(n * 2.4)], { radius: 7, color: "#fff", weight: 2, fillColor: color(p), fillOpacity: 1 });
        m.bindPopup(
          () =>
            `<div style="min-width:220px"><b dir="auto">${esc(p.n)}</b><div dir="ltr">${esc(p.c ?? "")} · ${esc(p.s ?? "")}</div>` +
            `<div dir="ltr">${esc(p.i[0] ?? "Branche unbekannt")}</div><div dir="ltr">${esc(CLASSIFICATIONS[p.k]?.label ?? p.k)}</div>` +
            `<div>العام: ${[p.y7 && "2027", p.y8 && "2028"].filter(Boolean).join(" / ") || "ما كاينش إعلان"} · Priority ${p.p}</div>` +
            `<div>${p.a ? "✓ BEWORBEN" : "NICHT BEWORBEN"}</div>` +
            `<div style="color:#9a5b06">${p.g === "address" ? "مكان التكوين حسب العنوان" : "موقع تقريبي (مركز المدينة/PLZ)"}</div>` +
            (p.hq ? `<div dir="ltr" style="color:#667085">HQ (Impressum): ${esc(p.hq)}</div>` : "") +
            `<a href="/companies/${p.id}">حل البروفيل ←</a></div>`,
        );
        return m;
      }),
    );
    if (shown.length && (f.state || f.city)) map.fitBounds(L.latLngBounds(shown.map((p) => [p.lat, p.lng])), { maxZoom: 11, padding: [30, 30] });
  }, [shown, ready, f.state, f.city]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => setF((o) => ({ ...o, [k]: e.target.value }));
  const sel = (k: keyof typeof f, label: string, opts: [string, string][]) => (
    <label className="min-w-0">
      <span className="label">{label}</span>
      <select className="field" value={f[k]} onChange={set(k)}>
        <option value="">الكل</option>
        {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );

  return (
    <>
      <div className="panel mb-4 grid grid-cols-2 gap-3 p-4 md:grid-cols-4 xl:grid-cols-8">
        {sel("state", "Bundesland", STATE_LIST.map((s) => [s, s]))}
        <label><span className="label">المدينة</span><input className="field" dir="ltr" value={f.city} onChange={set("city")} /></label>
        {sel("industry", "القطاع", SECTORS.map(([s]) => [s, s]))}
        {sel("k", "المهنة", [["exact", "نفس التخصص"], ...Object.entries(CLASSIFICATIONS).filter(([k]) => k !== "not_relevant").map(([k, v]) => [k, v.label] as [string, string])])}
        {sel("year", "العام", [["2027", "2027"], ["2028", "2028"]])}
        {sel("vacancy", "بلاصة حالية", [["yes", "كاينة"], ["no", "ما كايناش"]])}
        {sel("priority", "الأولوية", ["A", "B", "C", "D"].map((p) => [p, p]))}
        {sel("applied", "قدمت؟", [["yes", "قدمت"], ["no", "ما قدمتش"]])}
      </div>
      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-4 border-b border-line px-4 py-2.5 text-xs">
          <b className="num text-sm text-ink">{error ? "تعذر تحميل الخريطة" : points === null ? "كنحمل…" : `${shown.length} شركة فالخريطة`}</b>
          {[["#2d55d9", "بلاصة 2027/2028"], ["#0b1325", "مكوّن بلا بلاصة"], ["#0f7a55", "قدمت"], ["#98a2b3", "محتملة / قريبة"]].map(([c, l]) => (
            <span key={l} className="flex items-center gap-1.5 text-muted"><i className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />{l}</span>
          ))}
        </div>
        <div ref={el} dir="ltr" className="h-[70vh] min-h-[420px] w-full" />
      </div>
    </>
  );
}
