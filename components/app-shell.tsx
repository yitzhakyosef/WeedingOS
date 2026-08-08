"use client";

import type { ReactNode } from "react";
import {
  Banknote,
  Bell,
  Building2,
  CalendarDays,
  CheckSquare2,
  ChevronLeft,
  ClipboardCheck,
  FileText,
  HeartHandshake,
  LayoutDashboard,
  Menu,
  NotebookPen,
  Settings,
  Store,
  UsersRound,
  WalletCards,
  X,
  type LucideIcon,
} from "lucide-react";
import type { ModuleKey, Wedding } from "../lib/domain";
import { dateRangeLabel } from "../lib/calculations";

const NAV_ITEMS: Array<{ key: ModuleKey; label: string; icon: LucideIcon }> = [
  { key: "dashboard", label: "דשבורד", icon: LayoutDashboard },
  { key: "guests", label: "אורחים", icon: UsersRound },
  { key: "venues", label: "אולמות", icon: Building2 },
  { key: "vendors", label: "ספקים", icon: Store },
  { key: "budgetItems", label: "תקציב", icon: WalletCards },
  { key: "payments", label: "תשלומים", icon: Banknote },
  { key: "tasks", label: "משימות", icon: CheckSquare2 },
  { key: "eventDates", label: "יומן ותאריכים", icon: CalendarDays },
  { key: "documents", label: "מסמכים", icon: FileText },
  { key: "notes", label: "פתקים", icon: NotebookPen },
  { key: "decisions", label: "החלטות", icon: ClipboardCheck },
];

export function AppShell({
  wedding,
  active,
  onNavigate,
  mobileOpen,
  setMobileOpen,
  children,
}: {
  wedding: Wedding;
  active: ModuleKey;
  onNavigate: (key: ModuleKey) => void;
  mobileOpen: boolean;
  setMobileOpen: (value: boolean) => void;
  children: ReactNode;
}) {
  const navigate = (key: ModuleKey) => {
    onNavigate(key);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="app-shell">
      {mobileOpen ? <button className="drawer-scrim" aria-label="סגירת התפריט" onClick={() => setMobileOpen(false)} /> : null}
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <span className="brand-mark">W</span>
          <div><strong>WeddingOS</strong><small>כל החתונה. במקום אחד.</small></div>
          <button className="mobile-close" onClick={() => setMobileOpen(false)} aria-label="סגירה"><X size={20} /></button>
        </div>

        <button className="wedding-switcher" onClick={() => navigate("settings")}>
          <span className="couple-avatar"><HeartHandshake size={19} /></span>
          <span><small>האירוע שלנו</small><strong>{wedding.name}</strong><em>{dateRangeLabel(wedding.dateStart, wedding.dateEnd)}</em></span>
          <ChevronLeft size={17} />
        </button>

        <nav className="main-nav" aria-label="ניווט ראשי">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
            <button key={key} className={active === key ? "active" : ""} onClick={() => navigate(key)}>
              <Icon size={19} strokeWidth={1.8} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button className={active === "settings" ? "active" : ""} onClick={() => navigate("settings")}><Settings size={19} /><span>הגדרות</span></button>
          <div className="couple-card"><span>א</span><span>ב</span><div><strong>הזוג שלנו</strong><small>מנהלי האירוע</small></div></div>
        </div>
      </aside>

      <div className="content-shell">
        <header className="topbar">
          <button className="menu-trigger" onClick={() => setMobileOpen(true)} aria-label="פתיחת תפריט"><Menu size={21} /></button>
          <div className="mobile-brand"><span className="brand-mark">W</span><strong>WeddingOS</strong></div>
          <div className="topbar-actions">
            <button className="notification-button" aria-label="התראות"><Bell size={19} /><span /></button>
            <div className="date-chip"><CalendarDays size={16} /><span>{dateRangeLabel(wedding.dateStart, wedding.dateEnd)}</span></div>
          </div>
        </header>
        <main className="main-content">{children}</main>
      </div>

      <nav className="mobile-bottom-nav" aria-label="ניווט מהיר">
        {NAV_ITEMS.slice(0, 5).map(({ key, label, icon: Icon }) => (
          <button key={key} className={active === key ? "active" : ""} onClick={() => navigate(key)}>
            <Icon size={20} /><span>{label}</span>
          </button>
        ))}
        <button onClick={() => setMobileOpen(true)}><Menu size={20} /><span>עוד</span></button>
      </nav>
    </div>
  );
}
