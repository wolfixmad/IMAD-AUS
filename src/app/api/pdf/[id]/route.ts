import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pdfs } from "@/db/schema";
import { fetchSafe } from "@/lib/research/net";

export const dynamic = "force-dynamic";

/** Streams a catalogued public company PDF so the viewer can render it (only URLs stored by research). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [p] = Number.isInteger(id) ? await db.select({ url: pdfs.url }).from(pdfs).where(eq(pdfs.id, id)) : [];
  if (!p) return new Response("Not found", { status: 404 });
  const r = await fetchSafe(p.url, 20000);
  if (!r) return new Response("Source not reachable", { status: 502 });
  const download = new URL(req.url).searchParams.has("download");
  return new Response(r.body, {
    headers: { "Content-Type": "application/pdf", "X-Content-Type-Options": "nosniff", "Content-Disposition": `${download ? "attachment" : "inline"}; filename="firma-${id}.pdf"` },
  });
}
