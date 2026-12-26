"use client";
import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";

export function PdfViewer({ id, pages }: { id: number; pages: string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1.1);
  const [q, setQ] = useState("");
  const [state, setState] = useState("كنحمل الوثيقة…");
  const [ocr, setOcr] = useState<{ page: number; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let dead = false;
    (async () => {
      const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
      const d = await pdfjs.getDocument({ url: `/api/pdf/${id}` }).promise;
      if (!dead) {
        setDoc(d as unknown as PDFDocumentProxy);
        setState("");
      }
    })().catch(() => !dead && setState("المصدر ما متاحش دابا. النص المستخرج باقي لتحت."));
    return () => {
      dead = true;
    };
  }, [id]);

  useEffect(() => {
    if (!doc || !canvas.current) return;
    let task: { cancel: () => void; promise: Promise<unknown> } | undefined;
    let dead = false;
    (async () => {
      const p = await doc.getPage(page);
      if (dead || !canvas.current) return;
      const viewport = p.getViewport({ scale: zoom });
      const c = canvas.current;
      c.width = viewport.width;
      c.height = viewport.height;
      task = p.render({ canvas: c, canvasContext: c.getContext("2d")!, viewport });
      await task.promise;
    })().catch(() => {});
    return () => {
      dead = true;
      task?.cancel();
    };
  }, [doc, page, zoom]);

  async function runOcr() {
    if (!canvas.current) return;
    setBusy(true);
    try {
      const { createWorker } = await import("tesseract.js");
      const w = await createWorker("deu");
      const r = await w.recognize(canvas.current);
      await w.terminate();
      setOcr({ page, text: r.data.text });
    } catch {
      setOcr({ page, text: "OCR فشل (خاص الأنترنيت لتحميل نموذج اللغة)." });
    }
    setBusy(false);
  }

  const total = doc?.numPages ?? pages.length;
  const hits = q.length > 1 ? pages.map((t, i) => ({ i: i + 1, at: t.toLowerCase().indexOf(q.toLowerCase()), t })).filter((h) => h.at >= 0) : [];
  const text = ocr?.page === page ? ocr.text : pages[page - 1];

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
      <div className="panel min-w-0 overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <button className="btn !py-1" disabled={page <= 1} onClick={() => setPage(page - 1)}>السابق</button>
          <span className="num text-sm">{page} / {total}</span>
          <button className="btn !py-1" disabled={page >= total} onClick={() => setPage(page + 1)}>التالي</button>
          <span className="mx-2 h-5 w-px bg-line" />
          <button className="btn !py-1" onClick={() => setZoom((z) => Math.max(0.5, z - 0.2))} aria-label="صغر">−</button>
          <span className="num text-sm">{Math.round(zoom * 100)}%</span>
          <button className="btn !py-1" onClick={() => setZoom((z) => Math.min(3, z + 0.2))} aria-label="كبر">+</button>
          <button className="btn !py-1 ms-auto" disabled={busy || !doc} onClick={runOcr}>{busy ? "OCR كيخدم…" : "OCR لهاد الصفحة"}</button>
        </div>
        <div className="max-h-[75vh] overflow-auto bg-graphite/10 p-4" dir="ltr">
          {state && <p className="py-10 text-center text-sm text-muted" dir="rtl">{state}</p>}
          <canvas ref={canvas} className="mx-auto bg-white shadow-sm" />
        </div>
      </div>
      <div className="min-w-0 space-y-4">
        <div className="panel p-4">
          <label className="label">قلب وسط النص</label>
          <input className="field" value={q} onChange={(e) => setQ(e.target.value)} dir="ltr" placeholder="Produktdesigner…" />
          <ul className="mt-2 max-h-52 space-y-1 overflow-y-auto">
            {hits.map((h) => (
              <li key={h.i}>
                <button onClick={() => setPage(h.i)} className="w-full rounded-md px-2 py-1.5 text-start text-xs hover:bg-paper" dir="ltr">
                  <b>S. {h.i}</b> …{h.t.slice(Math.max(0, h.at - 40), h.at + 80)}…
                </button>
              </li>
            ))}
            {q.length > 1 && !hits.length && <li className="text-xs text-muted">ما لقينا والو.</li>}
          </ul>
        </div>
        <div className="panel p-4">
          <p className="label">النص ديال الصفحة {page}{ocr?.page === page ? " (OCR)" : ""}</p>
          <div className="max-h-80 overflow-y-auto whitespace-pre-wrap break-words text-xs leading-5" dir="ltr" lang="de">{text || "—"}</div>
        </div>
      </div>
    </div>
  );
}
