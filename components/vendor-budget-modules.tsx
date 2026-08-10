"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  AlertTriangle, CircleDollarSign, FileText, Plus, Store, WalletCards,
} from "lucide-react";
import type { BudgetItem, Vendor, WeddingDocument } from "../lib/domain";
import { dateLabel, formatMoney, vendorBalance } from "../lib/calculations";
import type { CrudActions } from "./module-types";
import {
  Button, ConfirmDialog, DateInput, EmptyState, ExportButton, Field, FormShell, Modal, Money,
  MoneyInput, PageHeader, Progress, SearchBox, StatCard, StatusBadge, TableActions, Toolbar,
} from "./ui";

const VENDOR_CATEGORIES = ["Venue", "Photographer", "Videographer", "DJ", "Rabbi", "Invitations", "Transportation", "Entertainment", "Design", "Flowers", "Wedding management", "Other"];
const CATEGORY_LABELS: Record<string, string> = { Venue: "אולם", Photographer: "צילום סטילס", Videographer: "וידאו", DJ: "DJ", Rabbi: "רב", Invitations: "הזמנות", Transportation: "הסעות", Entertainment: "אטרקציות", Design: "עיצוב", Flowers: "פרחים", "Wedding management": "ניהול חתונה", Other: "אחר" };
const BUDGET_CATEGORIES = ["Venue", "Food", "Alcohol", "Photography", "DJ", "Clothing", "Jewelry", "Invitations", "Design", "Transportation", "Accommodation", "Rabbi", "Entertainment", "Gifts", "Wedding management", "Miscellaneous"];
const BUDGET_LABELS: Record<string, string> = { Venue: "אולם", Food: "אוכל", Alcohol: "אלכוהול", Photography: "צילום", DJ: "DJ", Clothing: "לבוש", Jewelry: "תכשיטים", Invitations: "הזמנות", Design: "עיצוב", Transportation: "הסעות", Accommodation: "לינה", Rabbi: "רב", Entertainment: "אטרקציות", Gifts: "מתנות", "Wedding management": "ניהול חתונה", Miscellaneous: "שונות" };

const EMPTY_VENDOR: Partial<Vendor> = { vendorName: "", category: "Photographer", contactPerson: "", phone: "", email: "", website: "", quotedPriceAgorot: 0, agreedPriceAgorot: 0, depositAgorot: 0, amountPaidAgorot: 0, paymentDueDate: "", status: "Researching", rating: 0, notes: "" };
const EMPTY_BUDGET: Partial<BudgetItem> = { category: "Venue", description: "", plannedAmountAgorot: 0, actualAmountAgorot: 0, paidAmountAgorot: 0, vendorId: "", vendorName: "", dueDate: "", notes: "" };

export function VendorsModule({ vendors, documents, actions }: { vendors: Vendor[]; documents: WeddingDocument[]; actions: CrudActions }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [editing, setEditing] = useState<Partial<Vendor> | null>(null);
  const [deleting, setDeleting] = useState<Vendor | null>(null);
  const filtered = useMemo(() => vendors.filter((vendor) => `${vendor.vendorName} ${vendor.contactPerson}`.toLocaleLowerCase("he").includes(search.toLocaleLowerCase("he")) && (category === "all" || vendor.category === category) && (status === "all" || vendor.status === status)), [category, search, status, vendors]);
  const booked = vendors.filter((vendor) => vendor.status === "Booked");
  const agreed = vendors.reduce((sum, vendor) => sum + vendor.agreedPriceAgorot, 0);
  const paid = vendors.reduce((sum, vendor) => sum + vendor.amountPaidAgorot, 0);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    if (editing.id) await actions.update("vendors", editing.id, editing as Record<string, unknown>);
    else await actions.create("vendors", editing as Record<string, unknown>);
    setEditing(null);
  };

  return <div className="page-stack">
    <PageHeader eyebrow="ספקים" title="כל אנשי המקצוע, בלי לחפש בוואטסאפ" description="הצעות, סטטוס, תשלומים ומסמכים מחוברים לכל ספק.">
      <ExportButton entity="vendors" /><Button icon={Plus} onClick={() => setEditing({ ...EMPTY_VENDOR })}>הוספת ספק</Button>
    </PageHeader>
    <section className="stat-grid stat-grid-small">
      <StatCard icon={Store} label="ספקים ברשימה" value={vendors.length} hint={`${booked.length} נסגרו`} tone="green" />
      <StatCard icon={Store} label="עדיין בבדיקה" value={vendors.filter((vendor) => !["Booked", "Rejected"].includes(vendor.status)).length} hint="דורשים החלטה" tone="rose" />
      <StatCard icon={CircleDollarSign} label="סכום מוסכם" value={<Money value={agreed} compact />} hint={`${formatMoney(paid, true)} כבר שולמו`} tone="gold" />
      <StatCard icon={FileText} label="מסמכים מחוברים" value={documents.filter((document) => document.linkedVendorId).length} hint="חוזים, הצעות וקבלות" />
    </section>
    <section className="panel data-panel">
      <Toolbar><SearchBox value={search} onChange={setSearch} placeholder="חיפוש ספק או איש קשר" /><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">כל הקטגוריות</option>{VENDOR_CATEGORIES.map((item) => <option key={item} value={item}>{CATEGORY_LABELS[item]}</option>)}</select><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">כל הסטטוסים</option>{["Researching", "Contacted", "Meeting scheduled", "Quote received", "Negotiating", "Booked", "Rejected"].map((item) => <option key={item} value={item}>{item}</option>)}</select></Toolbar>
      {filtered.length ? <div className="table-wrap"><table><thead><tr><th>ספק</th><th>קטגוריה</th><th>סטטוס</th><th>הצעה</th><th>מוסכם</th><th>שולם</th><th>יתרה</th><th>מסמכים</th><th /></tr></thead><tbody>{filtered.map((vendor) => <tr key={vendor.id}><td><div className="name-cell"><span>{vendor.vendorName.slice(0, 2)}</span><div><strong>{vendor.vendorName}</strong><small>{vendor.contactPerson || vendor.phone || "ללא איש קשר"}</small></div></div></td><td>{CATEGORY_LABELS[vendor.category] ?? vendor.category}</td><td><StatusBadge value={vendor.status} /></td><td><Money value={vendor.quotedPriceAgorot} /></td><td><Money value={vendor.agreedPriceAgorot} /></td><td><Money value={vendor.amountPaidAgorot} /></td><td><strong><Money value={vendorBalance(vendor)} /></strong></td><td>{documents.filter((document) => document.linkedVendorId === vendor.id).length}</td><td><TableActions onEdit={() => setEditing({ ...vendor })} onDelete={() => setDeleting(vendor)} /></td></tr>)}</tbody></table></div> : <EmptyState title="אין ספקים להצגה" description={vendors.length ? "שנו את החיפוש או הסינון." : "הוסיפו ספק ראשון ועקבו אחר ההצעה עד לסגירה."} action={() => setEditing({ ...EMPTY_VENDOR })} actionLabel="הוספת ספק ראשון" />}
    </section>
    <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? "עריכת ספק" : "הוספת ספק"} description="כל המידע שנצטרך עד ליתרה האחרונה." wide>{editing ? <FormShell onSubmit={submit} onCancel={() => setEditing(null)} busy={actions.saving}>
      <Field label="שם הספק" required><input required value={editing.vendorName ?? ""} onChange={(event) => setEditing({ ...editing, vendorName: event.target.value })} /></Field>
      <Field label="קטגוריה" required><select value={editing.category} onChange={(event) => setEditing({ ...editing, category: event.target.value })}>{VENDOR_CATEGORIES.map((item) => <option key={item} value={item}>{CATEGORY_LABELS[item]}</option>)}</select></Field>
      <Field label="איש קשר"><input value={editing.contactPerson ?? ""} onChange={(event) => setEditing({ ...editing, contactPerson: event.target.value })} /></Field><Field label="טלפון"><input dir="ltr" type="tel" value={editing.phone ?? ""} onChange={(event) => setEditing({ ...editing, phone: event.target.value })} /></Field>
      <Field label="אימייל"><input dir="ltr" type="email" value={editing.email ?? ""} onChange={(event) => setEditing({ ...editing, email: event.target.value })} /></Field><Field label="אתר"><input dir="ltr" type="url" value={editing.website ?? ""} onChange={(event) => setEditing({ ...editing, website: event.target.value })} /></Field>
      <Field label="מחיר בהצעה"><MoneyInput value={editing.quotedPriceAgorot ?? 0} onChange={(value) => setEditing({ ...editing, quotedPriceAgorot: value })} /></Field><Field label="מחיר מוסכם"><MoneyInput value={editing.agreedPriceAgorot ?? 0} onChange={(value) => setEditing({ ...editing, agreedPriceAgorot: value })} /></Field>
      <Field label="מקדמה"><MoneyInput value={editing.depositAgorot ?? 0} onChange={(value) => setEditing({ ...editing, depositAgorot: value })} /></Field><Field label="סך ששולם"><MoneyInput value={editing.amountPaidAgorot ?? 0} onChange={(value) => setEditing({ ...editing, amountPaidAgorot: value })} /></Field>
      <Field label="מועד תשלום הבא"><DateInput value={editing.paymentDueDate ?? ""} onChange={(value) => setEditing({ ...editing, paymentDueDate: value })} /></Field><Field label="סטטוס"><select value={editing.status} onChange={(event) => setEditing({ ...editing, status: event.target.value })}>{["Researching", "Contacted", "Meeting scheduled", "Quote received", "Negotiating", "Booked", "Rejected"].map((item) => <option key={item} value={item}>{item}</option>)}</select></Field>
      <Field label="דירוג"><select value={editing.rating ?? 0} onChange={(event) => setEditing({ ...editing, rating: Number(event.target.value) })}><option value="0">טרם דורג</option>{[1,2,3,4,5].map((value) => <option key={value} value={value}>{value} / 5</option>)}</select></Field>
      <Field label="הערות" wide><textarea rows={3} value={editing.notes ?? ""} onChange={(event) => setEditing({ ...editing, notes: event.target.value })} /></Field>
    </FormShell> : null}</Modal>
    <ConfirmDialog open={Boolean(deleting)} title="למחוק את הספק?" description={`${deleting?.vendorName ?? "הספק"} יוסר. תשלומים ותקציב קיימים יישארו ללא קישור.`} onCancel={() => setDeleting(null)} busy={actions.saving} onConfirm={async () => { if (deleting) await actions.remove("vendors", deleting.id); setDeleting(null); }} />
  </div>;
}

export function BudgetModule({ items, vendors, totalBudget, actions }: { items: BudgetItem[]; vendors: Vendor[]; totalBudget: number; actions: CrudActions }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [editing, setEditing] = useState<Partial<BudgetItem> | null>(null);
  const [deleting, setDeleting] = useState<BudgetItem | null>(null);
  const filtered = items.filter((item) => `${item.description} ${item.vendorName}`.toLocaleLowerCase("he").includes(search.toLocaleLowerCase("he")) && (category === "all" || item.category === category));
  const planned = items.reduce((sum, item) => sum + item.plannedAmountAgorot, 0) || totalBudget;
  const actual = items.reduce((sum, item) => sum + item.actualAmountAgorot, 0);
  const paid = items.reduce((sum, item) => sum + item.paidAmountAgorot, 0);
  const baseBudget = totalBudget || planned;
  const categoryTotals = BUDGET_CATEGORIES.map((name) => ({ name, planned: items.filter((item) => item.category === name).reduce((sum, item) => sum + item.plannedAmountAgorot, 0), actual: items.filter((item) => item.category === name).reduce((sum, item) => sum + item.actualAmountAgorot, 0) })).filter((row) => row.planned || row.actual);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!editing) return;
    const vendor = vendors.find((item) => item.id === editing.vendorId);
    const payload = { ...editing, vendorName: vendor?.vendorName ?? editing.vendorName ?? "" } as Record<string, unknown>;
    if (editing.id) await actions.update("budgetItems", editing.id, payload); else await actions.create("budgetItems", payload);
    setEditing(null);
  };

  return <div className="page-stack budget-page">
    <PageHeader eyebrow="תקציב" title="שומרים על התמונה הגדולה" description="מתוכנן, התחייבנו, שולם ומה עוד נשאר — בלי הפתעות."><ExportButton entity="budgetItems" /><Button icon={Plus} onClick={() => setEditing({ ...EMPTY_BUDGET })}>סעיף תקציב</Button></PageHeader>
    {!totalBudget ? <div className="soft-warning"><AlertTriangle size={18} /><div><strong>עוד לא הוגדרה מסגרת תקציב כוללת</strong><p>אפשר להתחיל מסעיפים, אבל מסגרת כוללת תאפשר להבין כמה באמת נשאר.</p></div></div> : null}
    <section className="stat-grid stat-grid-small"><StatCard icon={WalletCards} label="תקציב מתוכנן" value={<Money value={baseBudget} compact />} hint="מסגרת כוללת" tone="green" /><StatCard icon={CircleDollarSign} label="התחייבויות" value={<Money value={actual} compact />} hint={`${baseBudget ? Math.round(actual / baseBudget * 100) : 0}% מהמסגרת`} tone="gold" /><StatCard icon={CircleDollarSign} label="שולם" value={<Money value={paid} compact />} hint={`${formatMoney(Math.max(0, actual - paid), true)} טרם שולמו`} tone="rose" /><StatCard icon={WalletCards} label="נותר בתקציב" value={<Money value={Math.max(0, baseBudget - actual)} compact />} hint={actual > baseBudget && baseBudget ? `חריגה של ${formatMoney(actual - baseBudget)}` : "זמין להחלטות הבאות"} /></section>
    <section className="budget-layout">
      <article className="panel category-budget-panel"><div className="panel-heading"><div><span className="eyebrow">לפי קטגוריה</span><h2>איפה הכסף נמצא</h2></div></div>{categoryTotals.length ? <div className="category-budget-list">{categoryTotals.map((row) => <div key={row.name}><div><span>{BUDGET_LABELS[row.name] ?? row.name}</span><strong>{formatMoney(row.actual || row.planned)}</strong></div><Progress value={row.planned ? row.actual / row.planned * 100 : row.actual ? 100 : 0} /><small className={row.actual > row.planned && row.planned ? "over-budget" : ""}>{row.actual > row.planned && row.planned ? `חריגה של ${formatMoney(row.actual - row.planned)}` : `מתוך ${formatMoney(row.planned)}`}</small></div>)}</div> : <EmptyState title="אין עדיין חלוקת תקציב" description="הוסיפו סעיפים כדי לראות איפה הכסף מתרכז." />}</article>
      <article className="panel budget-health"><span className="eyebrow">בריאות התקציב</span><div className="budget-health-ring" style={{ "--progress": `${baseBudget ? Math.min(100, actual / baseBudget * 100) : 0}%` } as React.CSSProperties}><strong>{baseBudget ? Math.round(actual / baseBudget * 100) : 0}%</strong><span>התחייבנו</span></div><div><p><span className="dot committed" />התחייבויות <strong>{formatMoney(actual)}</strong></p><p><span className="dot paid" />שולם <strong>{formatMoney(paid)}</strong></p><p><span className="dot upcoming" />טרם שולם <strong>{formatMoney(Math.max(0, actual - paid))}</strong></p></div></article>
    </section>
    <section className="panel data-panel"><Toolbar><SearchBox value={search} onChange={setSearch} placeholder="חיפוש סעיף או ספק" /><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">כל הקטגוריות</option>{BUDGET_CATEGORIES.map((item) => <option key={item} value={item}>{BUDGET_LABELS[item]}</option>)}</select></Toolbar>{filtered.length ? <div className="table-wrap"><table><thead><tr><th>קטגוריה / תיאור</th><th>מתוכנן</th><th>בפועל</th><th>שולם</th><th>נותר לתשלום</th><th>ספק</th><th>יעד</th><th /></tr></thead><tbody>{filtered.map((item) => <tr key={item.id}><td><strong>{item.description}</strong><small className="table-subline">{BUDGET_LABELS[item.category] ?? item.category}</small></td><td><Money value={item.plannedAmountAgorot} /></td><td className={item.actualAmountAgorot > item.plannedAmountAgorot && item.plannedAmountAgorot ? "negative-money" : ""}><Money value={item.actualAmountAgorot} /></td><td><Money value={item.paidAmountAgorot} /></td><td><strong><Money value={Math.max(0, item.actualAmountAgorot - item.paidAmountAgorot)} /></strong></td><td>{item.vendorName || "—"}</td><td>{item.dueDate ? dateLabel(item.dueDate, true) : "—"}</td><td><TableActions onEdit={() => setEditing({ ...item })} onDelete={() => setDeleting(item)} /></td></tr>)}</tbody></table></div> : <EmptyState title="אין סעיפי תקציב" description="התחילו מהקטגוריות הגדולות: אולם, צילום, מוזיקה ולבוש." action={() => setEditing({ ...EMPTY_BUDGET })} actionLabel="הוספת סעיף ראשון" />}</section>
    <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? "עריכת סעיף" : "סעיף תקציב חדש"} wide>{editing ? <FormShell onSubmit={submit} onCancel={() => setEditing(null)} busy={actions.saving}>
      <Field label="קטגוריה" required><select value={editing.category} onChange={(event) => setEditing({ ...editing, category: event.target.value })}>{BUDGET_CATEGORIES.map((item) => <option key={item} value={item}>{BUDGET_LABELS[item]}</option>)}</select></Field><Field label="תיאור" required><input required placeholder="למשל: צילום סטילס ווידאו" value={editing.description ?? ""} onChange={(event) => setEditing({ ...editing, description: event.target.value })} /></Field>
      <Field label="סכום מתוכנן"><MoneyInput value={editing.plannedAmountAgorot ?? 0} onChange={(value) => setEditing({ ...editing, plannedAmountAgorot: value })} /></Field><Field label="התחייבות בפועל"><MoneyInput value={editing.actualAmountAgorot ?? 0} onChange={(value) => setEditing({ ...editing, actualAmountAgorot: value })} /></Field><Field label="כבר שולם"><MoneyInput value={editing.paidAmountAgorot ?? 0} onChange={(value) => setEditing({ ...editing, paidAmountAgorot: value })} /></Field>
      <Field label="ספק"><select value={editing.vendorId ?? ""} onChange={(event) => setEditing({ ...editing, vendorId: event.target.value })}><option value="">ללא ספק</option>{vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.vendorName}</option>)}</select></Field><Field label="תאריך יעד"><DateInput value={editing.dueDate ?? ""} onChange={(value) => setEditing({ ...editing, dueDate: value })} /></Field><Field label="הערות" wide><textarea rows={3} value={editing.notes ?? ""} onChange={(event) => setEditing({ ...editing, notes: event.target.value })} /></Field>
    </FormShell> : null}</Modal>
    <ConfirmDialog open={Boolean(deleting)} title="למחוק את סעיף התקציב?" description={`${deleting?.description ?? "הסעיף"} יוסר מכל חישובי התקציב.`} onCancel={() => setDeleting(null)} busy={actions.saving} onConfirm={async () => { if (deleting) await actions.remove("budgetItems", deleting.id); setDeleting(null); }} />
  </div>;
}
