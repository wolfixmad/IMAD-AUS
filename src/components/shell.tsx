"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Archive, Award, BarChart3, Building2, ClipboardCheck, FileText, FolderLock, GraduationCap, LayoutDashboard,
  Mail, Map, Menu, PenLine, Radar, Route, Search, Send, X,
} from "lucide-react";

const NAV = [
  ["", [["/", "الرئيسية", LayoutDashboard], ["/companies", "الشركات", Building2], ["/map", "خريطة ألمانيا", Map], ["/emails", "الإيميلات", Mail], ["/ranking", "ترتيب الشركات", Award]]],
  ["التقديم", [["/applications", "الترشيحات ديالي", Send], ["/anschreiben", "Anschreiben", PenLine], ["/checklist", "لائحة التحقق", ClipboardCheck], ["/documents", "الوثائق ديالي", FolderLock]]],
  ["المهارات", [["/skills", "المهارات", GraduationCap], ["/roadmap", "خطة التطوير", Route]]],
  ["البحث", [["/research", "البحث العميق", Radar], ["/coverage", "تغطية البحث", BarChart3], ["/pdfs", "وثائق الشركات PDF", FileText], ["/settings", "النسخ الاحتياطي", Archive]]],
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  return (
    <div className="min-h-screen">
      <aside
        className={`fixed inset-y-0 start-0 z-[1200] flex w-64 flex-col bg-ink text-white transition-transform lg:translate-x-0 ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-4">
          <Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-sm font-bold">IS</span>
            <span dir="ltr" className="leading-tight">
              <span className="block text-sm font-semibold">Ausbildung</span>
              <span className="block text-xs text-white/55">Intelligence · DE</span>
            </span>
          </Link>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="سد القائمة"><X size={20} /></button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-6">
          {NAV.map(([group, items]) => (
            <div key={group} className="mt-3">
              {group && <p className="px-3 py-1.5 text-[11px] font-medium text-white/40">{group}</p>}
              {items.map(([href, label, Icon]) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${active(href) ? "bg-white/10 font-semibold text-white" : "text-white/65 hover:bg-white/5 hover:text-white"}`}
                >
                  <Icon size={17} strokeWidth={1.8} />
                  {label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <p className="border-t border-white/10 px-5 py-4 text-xs text-white/45">Imad Saayd · Casablanca → Deutschland<br />استعمال شخصي، بلا حساب.</p>
      </aside>
      {open && <div className="fixed inset-0 z-[1100] bg-ink/40 lg:hidden" onClick={() => setOpen(false)} />}
      <div className="lg:ps-64">
        <header className="sticky top-0 z-[1000] flex items-center gap-3 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur lg:px-10">
          <button className="btn !px-2.5 lg:hidden" onClick={() => setOpen(true)} aria-label="حل القائمة"><Menu size={18} /></button>
          <form action="/companies" className="relative w-full max-w-md">
            <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
            <input name="q" className="field !ps-9" placeholder="قلب على شركة، مدينة، منتوج…" aria-label="قلب على شركة" />
          </form>
          <span className="ms-auto hidden text-xs text-muted md:block" dir="ltr">Techn. Produktdesigner · MAK · 2027/2028</span>
        </header>
        <main className="fade-in mx-auto max-w-[1280px] px-4 py-6 lg:px-10 lg:py-8" key={path}>{children}</main>
      </div>
    </div>
  );
}
