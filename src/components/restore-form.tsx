"use client";
import { useState } from "react";

export function RestoreForm() {
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function run() {
    if (!file) return;
    setBusy(true);
    try {
      const r = await fetch("/api/restore", { method: "POST", body: await file.text(), headers: { "Content-Type": "application/json" } });
      const d = await r.json().catch(() => ({ error: "HTTP " + r.status }));
      setMsg(r.ok ? "تم الاسترجاع: " + Object.entries(d.counts).map(([k, v]) => `${k} ${v}`).join(" · ") : "فشل: " + d.error);
    } catch {
      setMsg("فشل الاتصال.");
    }
    setBusy(false);
  }
  return (
    <div>
      <input type="file" accept=".json,application/json" className="field" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <p className="mt-2 text-xs text-muted">كيدمج النسخة: السطور اللي عندها نفس المعرف كتتبدل، والباقي كيبقى. ما كيمسح والو.</p>
      <button className="btn btn-primary mt-3" disabled={!file || busy} onClick={run}>{busy ? "كنسترجع…" : "استرجع"}</button>
      {msg && <p role="status" className="mt-3 rounded-lg bg-accent-soft px-3 py-2 text-sm" dir="auto">{msg}</p>}
    </div>
  );
}
