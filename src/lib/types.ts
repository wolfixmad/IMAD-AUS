export type EmailRecord = {
  email: string;
  category: string;
  purpose: string;
  forAusbildung: boolean;
  source: string;
  where: string;
  checkedAt: string;
};
export type SourceRef = { url: string; title: string; type: "ba" | "official" | "pdf"; checkedAt: string };
export type Conflict = { field: string; values: { value: string; source: string }[] };
export type SkillHit = { skill: string; level: "required" | "preferred" | "mentioned" };
/** points === null means: cannot be evaluated (no evidence) → counts 0 */
export type ScoreRow = { factor: string; max: number; points: number | null; reason: string };
export type Assessment = {
  why: string[];
  matches: string[];
  gaps: string[];
  germanA2: string;
  germanNeeded: string;
  certificate: string;
  international: string;
  remote: string;
  relocation: string;
  qualifications: string;
  preferred: string[];
  missing: string[];
  next: string[];
};
export type WebData = {
  website: string;
  logoUrl?: string;
  careerUrl?: string;
  ausbildungUrl?: string;
  portalUrl?: string;
  description?: string;
  emails: EmailRecord[];
  address?: { street: string; plz: string; city: string; source: string };
  exactMention?: { url: string; snippet: string; year?: string };
  text?: string;
  pages: string[];
};
