"use client";

import { useMemo, useState, type FormEvent } from "react";
import { AlertTriangle, Banknote, CalendarClock, CheckCircle2, Clock3, Plus } from "lucide-react";
import type { Payment, Task, Vendor, Venue } from "../lib/domain";
import { dateLabel, formatMoney, paymentsDueSoon } from "../lib/calculations";
import type { CrudActions } from "./module-types";
import {
  Button, ConfirmDialog, EmptyState, ExportButton, Field, FormShell, Modal, Money,
  MoneyInput, PageHeader, SearchBox, StatCard, StatusBadge, TableActions, Toolbar,
} from "./ui";

const EMPTY_PAYMENT: Partial<Payment> = { vendorId: "", vendorName: "", description: "", amountAgorot: 0, paymentDate: "", dueDate: "", paymentMethod: "", status: "Upcoming", receiptDocumentId: "", notes: "" };
const EMPTY_TASK: Partial<Task> = { title: "", category: "General", description: "", assignedTo: "שנינו", priority: "Medium", dueDate: "", status: "To Do", linkedVendorId: "", linkedVenueId: "", notes: "" };

function relativeDue(date: string) {
  if (!date) return "ללא מועד";
  const today = new Date();
  const due = new Date(`${date}T12:00:00`);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
  const days = Math.ceil((due.getTime() - start.getTime()) / 86_400_000);
  if (days < 0) return `באיחור של ${Math.abs(days)} ימים`;
  if (days === 0) return "היום";
  if (days === 1) return "מחר";
  return `בעוד ${days} ימים`;
}

export function PaymentsModule({ payments, vendors, actions }: { payments: Payment[]; vendors: Vendor[]; actions: CrudActions }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [editing, setEditing] = useState<Partial<Payment> | null>(null);
  const [deleting, setDeleting] = useState<Payment | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const normalized = payments.map((payment) => payment.status !== "Paid" && payment.dueDate && payment.dueDate < today ? { ...payment, status: "Overdue" as const } : payment);
  const filtered = useMemo(() => normalized.filter((payment) => `${payment.description} ${payment.vendorName}`.toLocaleLowerCase("he").includes(search.toLocaleLowerCase("he")) && (status === "all" || payment.status === status)), [normalized, search, status]);
  const dueSoon = paymentsDueSoon(normalized, 30);
  const paid = normalized.filter((payment) => payment.status === "Paid").reduce((sum, payment) => sum + payment.amountAgorot, 0);
  const unpaid = normalized.filter((payment) => payment.status !== "Paid").reduce((sum, payment) => sum + payment.amountAgorot, 0);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!editing) return;
    const vendor = vendors.find((item) => item.id === editing.vendorId);
    const payload = { ...editing, vendorName: vendor?.vendorName ?? editing.vendorName ?? "" } as Record<string, unknown>;
    if (editing.id) await actions.update("payments", editing.id, payload); else await actions.create("payments", payload);
    setEditing(null);
  };

  return <div className="page-stack payment-page">
    <PageHeader eyebrow="תשלומים" title="יודעים מה יוצא, ולמה" description="לוח תשלומים מסודר עם תזכורות, סטטוס וקישור לספק."><ExportButton entity="payments" /><Button icon={Plus} onClick={() => setEditing({ ...EMPTY_PAYMENT })}>תשלום חדש</Button></PageHeader>
    {dueSoon.length ? <section className="payment-alert"><CalendarClock size={22} /><div><strong>{dueSoon.length} תשלומים ב-30 הימים הקרובים</strong><p>{formatMoney(dueSoon.reduce((sum, payment) => sum + payment.amountAgorot, 0))} מתוכננים לצאת בקרוב.</p></div><button onClick={() => setStatus("Upcoming")}>להצגת הקרובים</button></section> : null}
    <section className="stat-grid stat-grid-small"><StatCard icon={Banknote} label="כל התשלומים" value={<Money value={paid + unpaid} compact />} hint={`${payments.length} רשומות`} tone="green" /><StatCard icon={CheckCircle2} label="שולם" value={<Money value={paid} compact />} hint={`${normalized.filter((payment) => payment.status === "Paid").length} תשלומים`} tone="gold" /><StatCard icon={Clock3} label="טרם שולם" value={<Money value={unpaid} compact />} hint={`${dueSoon.length} בחודש הקרוב`} tone="rose" /><StatCard icon={AlertTriangle} label="באיחור" value={normalized.filter((payment) => payment.status === "Overdue").length} hint="דורשים טיפול" /></section>
    <section className="panel data-panel"><Toolbar><SearchBox value={search} onChange={setSearch} placeholder="חיפוש תשלום או ספק" /><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">כל הסטטוסים</option><option value="Upcoming">קרובים</option><option value="Paid">שולמו</option><option value="Overdue">באיחור</option></select></Toolbar>{filtered.length ? <div className="payment-list">{filtered.map((payment) => <article key={payment.id} className={`payment-row payment-${payment.status.toLowerCase()}`}><span className="payment-date-block"><strong>{payment.dueDate ? new Date(`${payment.dueDate}T12:00:00`).getDate() : "—"}</strong><small>{payment.dueDate ? new Intl.DateTimeFormat("he-IL", { month: "short" }).format(new Date(`${payment.dueDate}T12:00:00`)) : "ללא תאריך"}</small></span><div className="payment-copy"><strong>{payment.description}</strong><span>{payment.vendorName || "ללא ספק"} · {relativeDue(payment.dueDate)}</span></div><Money value={payment.amountAgorot} /><StatusBadge value={payment.status} /><TableActions onEdit={() => setEditing({ ...payment })} onDelete={() => setDeleting(payment)} /></article>)}</div> : <EmptyState title="אין תשלומים להצגה" description={payments.length ? "שנו את הסינון או החיפוש." : "הוסיפו תשלום ראשון כדי שלא יפתיע אתכם בהמשך."} action={() => setEditing({ ...EMPTY_PAYMENT })} actionLabel="הוספת תשלום" />}</section>
    <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? "עריכת תשלום" : "תשלום חדש"} wide>{editing ? <FormShell onSubmit={submit} onCancel={() => setEditing(null)} busy={actions.saving}>
      <Field label="תיאור" required><input required placeholder="למשל: מקדמה לצלם" value={editing.description ?? ""} onChange={(event) => setEditing({ ...editing, description: event.target.value })} /></Field><Field label="ספק"><select value={editing.vendorId ?? ""} onChange={(event) => setEditing({ ...editing, vendorId: event.target.value })}><option value="">ללא ספק</option>{vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.vendorName}</option>)}</select></Field>
      <Field label="סכום" required><MoneyInput required value={editing.amountAgorot ?? 0} onChange={(value) => setEditing({ ...editing, amountAgorot: value })} /></Field><Field label="תאריך יעד"><input type="date" value={editing.dueDate ?? ""} onChange={(event) => setEditing({ ...editing, dueDate: event.target.value })} /></Field><Field label="תאריך תשלום"><input type="date" value={editing.paymentDate ?? ""} onChange={(event) => setEditing({ ...editing, paymentDate: event.target.value })} /></Field>
      <Field label="אמצעי תשלום"><select value={editing.paymentMethod ?? ""} onChange={(event) => setEditing({ ...editing, paymentMethod: event.target.value })}><option value="">טרם נקבע</option><option value="Bank transfer">העברה בנקאית</option><option value="Credit card">כרטיס אשראי</option><option value="Check">צ׳ק</option><option value="Cash">מזומן</option><option value="Bit">Bit</option></select></Field><Field label="סטטוס"><select value={editing.status} onChange={(event) => setEditing({ ...editing, status: event.target.value as Payment["status"] })}><option value="Upcoming">קרוב</option><option value="Paid">שולם</option><option value="Overdue">באיחור</option></select></Field><Field label="הערות" wide><textarea rows={3} value={editing.notes ?? ""} onChange={(event) => setEditing({ ...editing, notes: event.target.value })} /></Field>
    </FormShell> : null}</Modal>
    <ConfirmDialog open={Boolean(deleting)} title="למחוק את התשלום?" description={`${deleting?.description ?? "התשלום"} יוסר מלוח התשלומים.`} onCancel={() => setDeleting(null)} busy={actions.saving} onConfirm={async () => { if (deleting) await actions.remove("payments", deleting.id); setDeleting(null); }} />
  </div>;
}

export function TasksModule({ tasks, vendors, venues, actions }: { tasks: Task[]; vendors: Vendor[]; venues: Venue[]; actions: CrudActions }) {
  const [search, setSearch] = useState("");
  const [view, setView] = useState("all");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [editing, setEditing] = useState<Partial<Task> | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const weekDate = new Date(); weekDate.setDate(weekDate.getDate() + 7); const week = weekDate.toISOString().slice(0, 10);
  const filtered = tasks.filter((task) => {
    const viewMatch = view === "all" || (view === "today" && task.dueDate === today) || (view === "week" && task.dueDate >= today && task.dueDate <= week) || (view === "overdue" && task.status !== "Done" && task.dueDate && task.dueDate < today) || (view === "completed" && task.status === "Done");
    return viewMatch && `${task.title} ${task.description}`.toLocaleLowerCase("he").includes(search.toLocaleLowerCase("he")) && (status === "all" || task.status === status) && (priority === "all" || task.priority === priority);
  }).sort((a, b) => (a.status === "Done" ? 1 : 0) - (b.status === "Done" ? 1 : 0) || a.dueDate.localeCompare(b.dueDate));
  const open = tasks.filter((task) => task.status !== "Done");
  const overdue = open.filter((task) => task.dueDate && task.dueDate < today);

  const submit = async (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (!editing) return; if (editing.id) await actions.update("tasks", editing.id, editing as Record<string, unknown>); else await actions.create("tasks", editing as Record<string, unknown>); setEditing(null); };

  return <div className="page-stack task-page">
    <PageHeader eyebrow="משימות" title="מה צריך לקרות עכשיו?" description="אחריות, עדיפות ותאריך — כדי ששום דבר חשוב לא ייפול בין הכיסאות."><Button icon={Plus} onClick={() => setEditing({ ...EMPTY_TASK })}>משימה חדשה</Button></PageHeader>
    <div className="view-tabs">{[["all", `הכול ${tasks.length}`], ["today", "היום"], ["week", "השבוע"], ["overdue", `באיחור ${overdue.length}`], ["completed", "הושלמו"]].map(([key, label]) => <button key={key} className={view === key ? "active" : ""} onClick={() => setView(key)}>{label}</button>)}</div>
    <section className="task-layout"><article className="panel data-panel"><Toolbar><SearchBox value={search} onChange={setSearch} placeholder="חיפוש משימה" /><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">כל הסטטוסים</option><option value="To Do">לביצוע</option><option value="In Progress">בתהליך</option><option value="Waiting">ממתינים</option><option value="Done">הושלם</option></select><select value={priority} onChange={(event) => setPriority(event.target.value)}><option value="all">כל העדיפויות</option><option value="Critical">קריטית</option><option value="High">גבוהה</option><option value="Medium">בינונית</option><option value="Low">נמוכה</option></select></Toolbar>{filtered.length ? <div className="task-list">{filtered.map((task) => <article key={task.id} className={task.status === "Done" ? "task-done" : ""}><button className="task-checkbox" aria-label={task.status === "Done" ? "פתיחת המשימה" : "סיום המשימה"} onClick={() => void actions.update("tasks", task.id, { status: task.status === "Done" ? "To Do" : "Done" })}>{task.status === "Done" ? <CheckCircle2 size={20} /> : <span />}</button><div className="task-copy"><strong>{task.title}</strong><p>{task.description || task.category}</p><div><StatusBadge value={task.priority} /><span>{task.assignedTo || "לא הוקצה"}</span><span className={task.status !== "Done" && task.dueDate < today ? "overdue-text" : ""}>{dateLabel(task.dueDate, true)} · {relativeDue(task.dueDate)}</span></div></div><StatusBadge value={task.status} /><TableActions onEdit={() => setEditing({ ...task })} onDelete={() => setDeleting(task)} /></article>)}</div> : <EmptyState title="אין משימות כאן" description={tasks.length ? "המסנן הזה נקי — אפשר לעבור לתצוגה אחרת." : "הוסיפו את הדבר הבא שצריך לקרות."} action={() => setEditing({ ...EMPTY_TASK })} actionLabel="משימה ראשונה" />}</article>
      <aside className="panel task-summary"><span className="eyebrow">תמונת מצב</span><div><strong>{open.length}</strong><span>פתוחות</span></div><div><strong>{overdue.length}</strong><span>באיחור</span></div><div><strong>{open.filter((task) => task.dueDate >= today && task.dueDate <= week).length}</strong><span>השבוע</span></div><div><strong>{tasks.filter((task) => task.status === "Done").length}</strong><span>הושלמו</span></div></aside>
    </section>
    <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? "עריכת משימה" : "משימה חדשה"} wide>{editing ? <FormShell onSubmit={submit} onCancel={() => setEditing(null)} busy={actions.saving}>
      <Field label="כותרת" required wide><input required value={editing.title ?? ""} onChange={(event) => setEditing({ ...editing, title: event.target.value })} /></Field><Field label="קטגוריה"><select value={editing.category} onChange={(event) => setEditing({ ...editing, category: event.target.value })}><option value="General">כללי</option><option value="Venue">אולם</option><option value="Vendor">ספק</option><option value="Budget">תקציב</option><option value="Guests">אורחים</option><option value="Documents">מסמכים</option></select></Field><Field label="אחריות"><input placeholder="אני, בן/בת הזוג, שנינו…" value={editing.assignedTo ?? ""} onChange={(event) => setEditing({ ...editing, assignedTo: event.target.value })} /></Field>
      <Field label="עדיפות"><select value={editing.priority} onChange={(event) => setEditing({ ...editing, priority: event.target.value as Task["priority"] })}><option value="Low">נמוכה</option><option value="Medium">בינונית</option><option value="High">גבוהה</option><option value="Critical">קריטית</option></select></Field><Field label="תאריך יעד"><input type="date" value={editing.dueDate ?? ""} onChange={(event) => setEditing({ ...editing, dueDate: event.target.value })} /></Field><Field label="סטטוס"><select value={editing.status} onChange={(event) => setEditing({ ...editing, status: event.target.value as Task["status"] })}><option value="To Do">לביצוע</option><option value="In Progress">בתהליך</option><option value="Waiting">ממתינים</option><option value="Done">הושלם</option></select></Field>
      <Field label="ספק מקושר"><select value={editing.linkedVendorId ?? ""} onChange={(event) => setEditing({ ...editing, linkedVendorId: event.target.value })}><option value="">ללא</option>{vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.vendorName}</option>)}</select></Field><Field label="אולם מקושר"><select value={editing.linkedVenueId ?? ""} onChange={(event) => setEditing({ ...editing, linkedVenueId: event.target.value })}><option value="">ללא</option>{venues.map((venue) => <option key={venue.id} value={venue.id}>{venue.name}</option>)}</select></Field><Field label="תיאור" wide><textarea rows={3} value={editing.description ?? ""} onChange={(event) => setEditing({ ...editing, description: event.target.value })} /></Field><Field label="הערות" wide><textarea rows={2} value={editing.notes ?? ""} onChange={(event) => setEditing({ ...editing, notes: event.target.value })} /></Field>
    </FormShell> : null}</Modal>
    <ConfirmDialog open={Boolean(deleting)} title="למחוק את המשימה?" description={`${deleting?.title ?? "המשימה"} תוסר לצמיתות.`} onCancel={() => setDeleting(null)} busy={actions.saving} onConfirm={async () => { if (deleting) await actions.remove("tasks", deleting.id); setDeleting(null); }} />
  </div>;
}
