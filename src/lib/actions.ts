"use server";
import { createHash } from "crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { applications, communications, companies, personalDocs, userState } from "@/db/schema";
import { SENT_STATUSES, STATE_LIST, STATUSES } from "./constants";
import { crawlBatch, crawlCompany } from "./research/crawl";
import { harvestQuery } from "./research/harvest";

const str = (f: FormData, k: string, max = 4000) => String(f.get(k) ?? "").trim().slice(0, max) || null;

export async function saveApplication(f: FormData) {
  const companyId = str(f, "companyId")!;
  let status = str(f, "status") ?? "Nicht beworben";
  if (!(status in STATUSES)) status = "Nicht beworben";
  const confirm = f.get("confirmed") === "on";
  let appliedAt = str(f, "appliedAt");
  // Green "BEWORBEN" only after an explicit manual confirmation (or a status that presupposes sending).
  const confirmedSent = confirm || SENT_STATUSES.includes(status);
  if (confirm && ["Nicht beworben", "Recherche läuft", "Bereit zur Bewerbung", "Bewerbung vorbereitet"].includes(status)) status = "Beworben";
  if (confirmedSent && !appliedAt) appliedAt = new Date().toISOString().slice(0, 10);
  const row = {
    companyId, status, confirmedSent,
    appliedAt: confirmedSent ? appliedAt : null,
    email: str(f, "email"), contact: str(f, "contact"), method: str(f, "method"), documents: str(f, "documents"),
    responseAt: str(f, "responseAt"), followUpAt: str(f, "followUpAt"), interviewAt: str(f, "interviewAt"),
    outcome: str(f, "outcome"), notes: str(f, "notes"), updatedAt: new Date(),
  };
  await db.insert(applications).values(row).onConflictDoUpdate({ target: applications.companyId, set: row });
  revalidatePath("/", "layout");
}

export async function addCommunication(f: FormData) {
  const companyId = str(f, "companyId")!;
  const text = str(f, "text");
  if (!text) return;
  await db.insert(communications).values({ companyId, text, channel: str(f, "channel") ?? "E-Mail", date: str(f, "date") ?? new Date().toISOString().slice(0, 10) });
  revalidatePath(`/companies/${companyId}`);
}

export async function researchCompany(f: FormData) {
  const id = str(f, "companyId")!;
  const [c] = await db.select().from(companies).where(eq(companies.id, id));
  if (c) await crawlCompany(c);
  revalidatePath(`/companies/${id}`);
}

export type RunState = { message: string } | null;

export async function runSearch(_: RunState, f: FormData): Promise<RunState> {
  const q = str(f, "query", 100);
  if (!q) return { message: "كتب كلمة البحث." };
  try {
    const r = await harvestQuery(q, f.get("potential") === "on", 5, 250);
    revalidatePath("/", "layout");
    return { message: `«${q}»: لقينا ${r.found} إعلان، حتافظنا بـ ${r.kept}. شركات جداد: ${r.created}، تحدثو: ${r.updated}، أخطاء: ${r.failed}.` };
  } catch (e) {
    return { message: "البحث فشل: " + (e as Error).message };
  }
}

export async function runCrawl(_: RunState, f: FormData): Promise<RunState> {
  const state = str(f, "state", 40);
  try {
    const r = await crawlBatch(15, state && STATE_LIST.includes(state) ? state : undefined);
    revalidatePath("/", "layout");
    return { message: r.checked ? `فحصنا ${r.checked} موقع: ${r.ok} تأكدنا منهم، ${r.failed} ما نجحوش.` : "ما بقا حتى شركة ما تفحصاتش فهاد الاختيار." };
  } catch (e) {
    return { message: "الدفعة فشلات: " + (e as Error).message };
  }
}

export async function setState(key: string, value: unknown) {
  if (!/^(skill|check|roadmap|para):[\w\-äöüÄÖÜß /().]{1,80}$/.test(key)) return;
  await db.insert(userState).values({ key, value, updatedAt: new Date() }).onConflictDoUpdate({ target: userState.key, set: { value, updatedAt: new Date() } });
  revalidatePath("/", "layout");
}

export async function setSkillLevel(f: FormData) {
  await setState("skill:" + str(f, "skill"), str(f, "level"));
}

export async function toggleItem(f: FormData) {
  await setState(str(f, "key")!, f.get("done") === "1");
}

export async function addCheckItem(f: FormData) {
  const label = str(f, "label", 200);
  if (label) await setState("check:custom-" + Date.now(), { label, done: false });
}

export async function toggleCustom(f: FormData) {
  await setState(str(f, "key")!, { label: str(f, "label"), done: f.get("done") === "1" });
}

export async function uploadDoc(f: FormData) {
  const file = f.get("file");
  if (!(file instanceof File) || !file.size || file.size > 8_000_000) return;
  const buf = Buffer.from(await file.arrayBuffer());
  await db.insert(personalDocs).values({
    name: file.name.slice(0, 200), mime: file.type || "application/octet-stream", size: file.size,
    category: str(f, "category") ?? "Sonstiges", note: str(f, "note"),
    sha256: createHash("sha256").update(buf).digest("hex"), data: buf.toString("base64"),
  });
  revalidatePath("/documents");
}

export async function deleteDoc(f: FormData) {
  await db.delete(personalDocs).where(eq(personalDocs.id, Number(f.get("id"))));
  revalidatePath("/documents");
}
