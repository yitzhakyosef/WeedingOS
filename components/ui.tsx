"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Download,
  Inbox,
  LoaderCircle,
  Plus,
  Search,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { displayDateToIso, formatMoney, isoToDisplayDate } from "../lib/calculations";

export function Button({
  children,
  variant = "primary",
  icon: Icon,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  icon?: LucideIcon;
}) {
  return (
    <button className={`button button-${variant}`} {...props}>
      {Icon ? <Icon size={17} strokeWidth={1.9} aria-hidden="true" /> : null}
      <span>{children}</span>
    </button>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children ? <div className="page-actions">{children}</div> : null}
    </header>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
  tone?: "default" | "green" | "gold" | "rose";
}) {
  return (
    <article className={`stat-card stat-card-${tone}`}>
      <div className="stat-icon"><Icon size={19} strokeWidth={1.8} /></div>
      <span>{label}</span>
      <strong>{value}</strong>
      {hint ? <small>{hint}</small> : null}
    </article>
  );
}

const STATUS_LABELS: Record<string, string> = {
  "Not contacted": "טרם פנינו",
  "Invitation sent": "הזמנה נשלחה",
  Pending: "ממתינים",
  Confirmed: "אישרו",
  Declined: "לא מגיעים",
  Researching: "בבדיקה",
  Contacted: "יצרנו קשר",
  "Meeting scheduled": "פגישה נקבעה",
  "Quote received": "הצעה התקבלה",
  Negotiating: "במשא ומתן",
  Booked: "נסגר",
  Rejected: "נפסל",
  Upcoming: "קרוב",
  Paid: "שולם",
  Overdue: "באיחור",
  "To Do": "לביצוע",
  "In Progress": "בתהליך",
  Waiting: "ממתינים",
  Done: "הושלם",
  Low: "נמוכה",
  Medium: "בינונית",
  High: "גבוהה",
  Critical: "קריטית",
  Open: "פתוחה",
  "In review": "בבחינה",
  Decided: "הוחלט",
  Evaluating: "בהשוואה",
};

export function StatusBadge({ value }: { value: string }) {
  const normalized = value.toLowerCase().replaceAll(" ", "-");
  return <span className={`status-badge status-${normalized}`}>{STATUS_LABELS[value] ?? value}</span>;
}

export function SearchBox({
  value,
  onChange,
  placeholder = "חיפוש...",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="search-box">
      <Search size={17} aria-hidden="true" />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </label>
  );
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="toolbar">{children}</div>;
}

export function EmptyState({
  title,
  description,
  action,
  actionLabel,
}: {
  title: string;
  description: string;
  action?: () => void;
  actionLabel?: string;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Inbox size={25} /></span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && actionLabel ? <Button icon={Plus} onClick={action}>{actionLabel}</Button> : null}
    </div>
  );
}

export function Money({ value, compact = false }: { value: number; compact?: boolean }) {
  return <span className="money" dir="ltr">{formatMoney(value, compact)}</span>;
}

export function Progress({ value, label }: { value: number; label?: string }) {
  const safe = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div className="progress-wrap">
      {label ? <div className="progress-label"><span>{label}</span><strong>{Math.round(safe)}%</strong></div> : null}
      <div className="progress-track"><span style={{ width: `${safe}%` }} /></div>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`modal-card ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-header">
          <div><h2>{title}</h2>{description ? <p>{description}</p> : null}</div>
          <button className="icon-button" onClick={onClose} aria-label="סגירה"><X size={20} /></button>
        </header>
        {children}
      </section>
    </div>
  );
}

export function FormShell({
  onSubmit,
  onCancel,
  children,
  submitLabel = "שמירה",
  busy = false,
}: {
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  children: ReactNode;
  submitLabel?: string;
  busy?: boolean;
}) {
  return (
    <form onSubmit={onSubmit} className="form-shell">
      <div className="form-grid">{children}</div>
      <footer className="form-actions">
        <Button type="button" variant="ghost" onClick={onCancel}>ביטול</Button>
        <Button type="submit" disabled={busy} icon={busy ? LoaderCircle : Check}>{busy ? "שומר…" : submitLabel}</Button>
      </footer>
    </form>
  );
}

export function Field({
  label,
  required,
  hint,
  wide,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={`field ${wide ? "field-wide" : ""}`}>
      <span>{label}{required ? <em>*</em> : null}</span>
      {children}
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

export function MoneyInput({ value, onChange, required }: { value: number; onChange: (agorot: number) => void; required?: boolean }) {
  return (
    <div className="money-input" dir="ltr">
      <span>₪</span>
      <input
        type="number"
        min="0"
        step="1"
        required={required}
        value={value ? value / 100 : ""}
        onChange={(event) => onChange(Math.max(0, Math.round(Number(event.target.value || 0) * 100)))}
      />
    </div>
  );
}

export function DateInput({
  value,
  onChange,
  required,
  ariaLabel,
}: {
  value: string;
  onChange: (isoDate: string) => void;
  required?: boolean;
  ariaLabel?: string;
}) {
  const [draft, setDraft] = useState(() => ({ source: value, text: isoToDisplayDate(value) }));
  const display = draft.source === value ? draft.text : isoToDisplayDate(value);

  const update = (rawValue: string) => {
    const digits = rawValue.replace(/\D/g, "").slice(0, 8);
    const formatted = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)]
      .filter(Boolean)
      .join("/");
    setDraft({ source: value, text: formatted });
    if (!formatted) onChange("");
    if (formatted.length === 10) {
      const iso = displayDateToIso(formatted);
      if (iso) onChange(iso);
    }
  };

  return (
    <input
      type="text"
      dir="ltr"
      inputMode="numeric"
      autoComplete="off"
      placeholder="DD/MM/YYYY"
      aria-label={ariaLabel}
      required={required}
      pattern="\d{2}/\d{2}/\d{4}"
      title="יש להזין תאריך בפורמט DD/MM/YYYY"
      value={display}
      onChange={(event) => update(event.target.value)}
      onBlur={(event) => {
        const valid = !display || Boolean(displayDateToIso(display));
        event.currentTarget.setCustomValidity(valid ? "" : "יש להזין תאריך תקין בפורמט DD/MM/YYYY");
      }}
    />
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  onCancel,
  onConfirm,
  busy,
}: {
  open: boolean;
  title: string;
  description: string;
  onCancel: () => void;
  onConfirm: () => void;
  busy?: boolean;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} description={description}>
      <div className="confirm-visual"><AlertTriangle size={24} /></div>
      <div className="form-actions">
        <Button variant="ghost" onClick={onCancel}>ביטול</Button>
        <Button variant="danger" icon={Trash2} disabled={busy} onClick={onConfirm}>{busy ? "מוחק…" : "כן, למחוק"}</Button>
      </div>
    </Modal>
  );
}

export function ExportButton({ entity }: { entity: string }) {
  return (
    <Button variant="secondary" icon={Download} onClick={() => window.location.assign(`/api/export/${entity}`)}>
      יצוא CSV
    </Button>
  );
}

export function LoadingScreen() {
  return (
    <div className="loading-screen">
      <div className="brand-mark">W</div>
      <LoaderCircle className="spin" size={24} />
      <strong>מסדרים את כל פרטי החתונה…</strong>
      <span>רגע אחד ו-WeddingOS מוכן</span>
    </div>
  );
}

export function ErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="loading-screen error-screen">
      <AlertTriangle size={30} />
      <strong>לא הצלחנו לטעון את המרחב</strong>
      <span>{message}</span>
      <Button onClick={onRetry} icon={ArrowLeft}>לנסות שוב</Button>
    </div>
  );
}

export function TableActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="table-actions">
      <button onClick={onEdit}>עריכה</button>
      <button className="delete-link" onClick={onDelete}>מחיקה</button>
    </div>
  );
}
