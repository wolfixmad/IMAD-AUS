import { restore } from "@/lib/backup";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  // block cross-site form posts (there is no login, so this is the CSRF guard)
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || new URL(origin).host !== host) return Response.json({ error: "Origin refused" }, { status: 403 });
  try {
    const counts = await restore(JSON.parse(await req.text()));
    return Response.json({ ok: true, counts });
  } catch (e) {
    return Response.json({ error: (e as Error).message.slice(0, 200) }, { status: 400 });
  }
}
