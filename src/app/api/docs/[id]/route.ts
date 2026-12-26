import { eq } from "drizzle-orm";
import { db } from "@/db";
import { personalDocs } from "@/db/schema";

export const dynamic = "force-dynamic";

/** Returns the uploaded file byte-for-byte. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [d] = Number.isInteger(id) ? await db.select().from(personalDocs).where(eq(personalDocs.id, id)) : [];
  if (!d) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(Buffer.from(d.data, "base64")), {
    headers: {
      "Content-Type": "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(d.name)}`,
    },
  });
}
