import { toggleItem } from "@/lib/actions";

export function CheckRow({ id, done, title, note }: { id: string; done: boolean; title: string; note?: React.ReactNode }) {
  return (
    <form action={toggleItem} className="flex items-start gap-3 px-5 py-3">
      <input type="hidden" name="key" value={id} />
      <input type="hidden" name="done" value={done ? "0" : "1"} />
      <button aria-label={done ? "حيد العلامة" : "علّم كمكتمل"} className={`mt-0.5 grid h-5 w-5 shrink-0 cursor-pointer place-items-center rounded-md border text-xs ${done ? "border-ok bg-ok text-white" : "border-ink/25 bg-white"}`}>
        {done ? "✓" : ""}
      </button>
      <div className="min-w-0">
        <p className={`text-sm font-medium ${done ? "text-muted line-through" : "text-ink"}`}>{title}</p>
        {note && <p className="text-xs text-muted">{note}</p>}
      </div>
    </form>
  );
}
