"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { FileDown, FileUp, Plus, Trash2, UserRoundCheck, UsersRound } from "lucide-react";
import type { Guest } from "../lib/domain";
import type { CrudActions } from "./module-types";
import {
  Button, ConfirmDialog, EmptyState, ExportButton, Field, FormShell, Modal,
  PageHeader, Progress, SearchBox, StatCard, StatusBadge, TableActions, Toolbar,
} from "./ui";

const EMPTY_GUEST: Partial<Guest> = {
  firstName: "", lastName: "", familyName: "", groupName: "", side: "Mutual", relationship: "",
  phone: "", email: "", numberInvited: 1, numberConfirmed: 0,
  rsvpStatus: "Not contacted", adults: 1, children: 0, specialMeal: "",
  accessibilityNeeds: "", transportNeeded: false, notes: "", tableNumber: "",
};

const SIDE_LABELS: Record<string, string> = { Groom: "צד החתן", Bride: "צד הכלה", Mutual: "משותפים" };

type GuestImportPreview = {
  fileName: string;
  rows: Array<Record<string, unknown>>;
  errors: string[];
};

function normalizedHeader(value: string) {
  return value.trim().toLocaleLowerCase("he").replace(/[\s_\-/]+/g, "");
}

function normalizedSide(value: unknown): Guest["side"] | null {
  const side = normalizedHeader(String(value ?? ""));
  if (!side || ["mutual", "משותף", "משותפים"].includes(side)) return "Mutual";
  if (["groom", "חתן", "צדהחתן"].includes(side)) return "Groom";
  if (["bride", "כלה", "צדהכלה"].includes(side)) return "Bride";
  return null;
}

export function GuestsModule({ guests, actions }: { guests: Guest[]; actions: CrudActions }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [side, setSide] = useState("all");
  const [sort, setSort] = useState("name");
  const [editing, setEditing] = useState<Partial<Guest> | null>(null);
  const [deleting, setDeleting] = useState<Guest | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkConfirm, setBulkConfirm] = useState(false);
  const [importPreview, setImportPreview] = useState<GuestImportPreview | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("he");
    return guests
      .filter((guest) => !query || `${guest.firstName} ${guest.lastName} ${guest.familyName} ${guest.groupName} ${guest.phone}`.toLocaleLowerCase("he").includes(query))
      .filter((guest) => status === "all" || guest.rsvpStatus === status)
      .filter((guest) => side === "all" || guest.side === side)
      .sort((a, b) => {
        if (sort === "group") return a.groupName.localeCompare(b.groupName, "he");
        if (sort === "rsvp") return a.rsvpStatus.localeCompare(b.rsvpStatus);
        return `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`, "he");
      });
  }, [guests, search, side, sort, status]);

  const invited = guests.reduce((sum, guest) => sum + guest.numberInvited, 0);
  const confirmed = guests.reduce((sum, guest) => sum + guest.numberConfirmed, 0);
  const declined = guests.filter((guest) => guest.rsvpStatus === "Declined").reduce((sum, guest) => sum + guest.numberInvited, 0);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    const payload = { ...editing } as Record<string, unknown>;
    if (editing.id) await actions.update("guests", editing.id, payload);
    else await actions.create("guests", payload);
    setEditing(null);
  };

  const readGuestFile = async (file?: File) => {
    if (!file) return;
    try {
      let sheetRows: unknown[][];
      if (file.name.toLocaleLowerCase().endsWith(".csv")) {
        const parse = (line: string) => line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((value) => value.trim().replace(/^"|"$/g, "").replaceAll('""', '"'));
        sheetRows = (await file.text()).replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean).map(parse);
      } else {
        const { readSheet } = await import("read-excel-file/browser");
        sheetRows = await readSheet(file);
      }
      const [headerRow = [], ...dataRows] = sheetRows;
      const headers = headerRow.map((header) => String(header ?? ""));
      const sourceRows = dataRows.map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""])));
      const rows: Array<Record<string, unknown>> = [];
      const errors: string[] = [];
      const aliases: Record<string, keyof Guest | "fullName"> = {
        firstname: "firstName", שםפרטי: "firstName", lastname: "lastName", שםמשפחה: "lastName",
        fullname: "fullName", שםמלא: "fullName", familyname: "familyName", משפחה: "familyName",
        שיוךלמשפחה: "familyName", groupname: "groupName", קבוצה: "groupName", שיוךלקבוצה: "groupName",
        משפחהקבוצה: "groupName", phone: "phone", טלפון: "phone", נייד: "phone",
        email: "email", אימייל: "email", side: "side", צד: "side",
        numberinvited: "numberInvited", מוזמנים: "numberInvited", notes: "notes", הערות: "notes",
      };

      sourceRows.forEach((source, index) => {
        const imported: Record<string, unknown> = {};
        Object.entries(source).forEach(([header, value]) => {
          const key = aliases[normalizedHeader(header)];
          if (key) imported[key] = typeof value === "string" ? value.trim() : value;
        });
        if (!imported.firstName && imported.fullName) {
          const [firstName, ...rest] = String(imported.fullName).trim().split(/\s+/);
          imported.firstName = firstName;
          imported.lastName = rest.join(" ");
        }
        const side = normalizedSide(imported.side);
        if (!String(imported.firstName ?? "").trim()) {
          errors.push(`שורה ${index + 2}: חסר שם פרטי או שם מלא.`);
          return;
        }
        if (!side) {
          errors.push(`שורה ${index + 2}: הצד חייב להיות חתן, כלה או משותף.`);
          return;
        }
        const invited = Math.max(1, Number(imported.numberInvited || 1));
        rows.push({ ...EMPTY_GUEST, ...imported, side, numberInvited: invited, adults: invited });
      });
      setImportPreview({ fileName: file.name, rows, errors });
    } catch {
      setImportPreview({ fileName: file.name, rows: [], errors: ["לא הצלחנו לקרוא את הקובץ. ודאו שזהו קובץ Excel או CSV תקין."] });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const downloadTemplate = async () => {
    const { default: writeXlsxFile } = await import("write-excel-file/browser");
    await writeXlsxFile([["שם פרטי", "שם משפחה", "שיוך למשפחה", "קבוצה", "צד"].map((value) => ({ value, fontWeight: "bold" as const }))], {
      sheet: "אורחים", rightToLeft: true, columns: [{ width: 18 }, { width: 18 }, { width: 22 }, { width: 20 }, { width: 14 }],
    }).toFile("WeddingOS-guest-import-template.xlsx");
  };

  const deleteSelected = async () => {
    for (const guestId of selected) await actions.remove("guests", guestId);
    setSelected([]);
    setBulkConfirm(false);
  };

  return (
    <div className="page-stack">
      <PageHeader eyebrow="רשימת האורחים" title="מי חוגג איתנו?" description="משפחות, אישורי הגעה, צרכים מיוחדים וכל פרט שחשוב לזכור.">
        <input ref={fileRef} hidden type="file" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" onChange={(event) => void readGuestFile(event.target.files?.[0])} />
        <Button variant="ghost" icon={FileDown} onClick={() => void downloadTemplate()}>הורדת תבנית</Button>
        <Button variant="secondary" icon={FileUp} onClick={() => fileRef.current?.click()}>ייבוא Excel</Button>
        <Button icon={Plus} onClick={() => setEditing({ ...EMPTY_GUEST })}>הוספת אורחים</Button>
      </PageHeader>

      <section className="stat-grid stat-grid-small">
        <StatCard icon={UsersRound} label="סה״כ מוזמנים" value={invited} hint={`${guests.length} רשומות / משפחות`} tone="green" />
        <StatCard icon={UserRoundCheck} label="אישרו הגעה" value={confirmed} hint={`${invited ? Math.round((confirmed / invited) * 100) : 0}% מהמוזמנים`} tone="gold" />
        <StatCard icon={UsersRound} label="ממתינים" value={Math.max(0, invited - confirmed - declined)} hint="עדיין ללא תשובה" tone="rose" />
        <StatCard icon={UsersRound} label="לא מגיעים" value={declined} hint="מעודכן לפי RSVP" />
      </section>

      <section className="panel data-panel">
        <Toolbar>
          <SearchBox value={search} onChange={setSearch} placeholder="חיפוש לפי שם, משפחה או טלפון" />
          <select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">כל הסטטוסים</option><option value="Not contacted">טרם פנינו</option><option value="Invitation sent">הזמנה נשלחה</option><option value="Pending">ממתינים</option><option value="Confirmed">אישרו</option><option value="Declined">לא מגיעים</option></select>
          <select value={side} onChange={(event) => setSide(event.target.value)}><option value="all">שני הצדדים</option><option value="Groom">צד החתן</option><option value="Bride">צד הכלה</option><option value="Mutual">משותפים</option></select>
          <select value={sort} onChange={(event) => setSort(event.target.value)}><option value="name">מיון לפי שם</option><option value="group">מיון לפי משפחה</option><option value="rsvp">מיון לפי RSVP</option></select>
          <ExportButton entity="guests" />
          {selected.length ? <Button variant="danger" icon={Trash2} onClick={() => setBulkConfirm(true)}>מחיקת {selected.length}</Button> : null}
        </Toolbar>

        {filtered.length ? (
          <>
            <div className="table-wrap">
              <table>
                <thead><tr><th className="check-cell"><input aria-label="בחירת הכול" type="checkbox" checked={filtered.length > 0 && filtered.every((guest) => selected.includes(guest.id))} onChange={(event) => setSelected(event.target.checked ? filtered.map((guest) => guest.id) : [])} /></th><th>שם / משפחה</th><th>צד</th><th>מוזמנים</th><th>אישרו</th><th>סטטוס RSVP</th><th>קשר</th><th>טלפון</th><th /></tr></thead>
                <tbody>{filtered.map((guest) => <tr key={guest.id}>
                  <td className="check-cell"><input aria-label={`בחירת ${guest.firstName}`} type="checkbox" checked={selected.includes(guest.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, guest.id] : current.filter((id) => id !== guest.id))} /></td>
                  <td><div className="name-cell"><span>{guest.firstName.slice(0, 1)}{guest.lastName.slice(0, 1)}</span><div><strong>{guest.firstName} {guest.lastName}</strong><small>{[guest.familyName, guest.groupName].filter(Boolean).join(" · ") || "ללא שיוך"}</small></div></div></td>
                  <td>{SIDE_LABELS[guest.side]}</td><td>{guest.numberInvited}</td><td>{guest.numberConfirmed}</td><td><StatusBadge value={guest.rsvpStatus} /></td><td>{guest.relationship || "—"}</td><td dir="ltr">{guest.phone || "—"}</td>
                  <td><TableActions onEdit={() => setEditing({ ...guest })} onDelete={() => setDeleting(guest)} /></td>
                </tr>)}</tbody>
              </table>
            </div>
            <div className="table-footer"><span>מציגים {filtered.length} מתוך {guests.length} רשומות</span><Progress value={invited ? confirmed / invited * 100 : 0} /></div>
          </>
        ) : <EmptyState title="לא נמצאו אורחים" description={guests.length ? "נסו לשנות את החיפוש או הסינון." : "התחילו ממשפחה אחת, ותנו לרשימה לגדול בהדרגה."} action={() => setEditing({ ...EMPTY_GUEST })} actionLabel="הוספת האורחים הראשונים" />}
      </section>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? "עריכת אורחים" : "הוספת אורחים"} description="אפשר לנהל משפחה שלמה כרשומה אחת." wide>
        {editing ? <FormShell onSubmit={submit} onCancel={() => setEditing(null)} busy={actions.saving}>
          <Field label="שם פרטי / שם המשפחה" required><input required value={editing.firstName ?? ""} onChange={(event) => setEditing({ ...editing, firstName: event.target.value })} /></Field>
          <Field label="שם משפחה"><input value={editing.lastName ?? ""} onChange={(event) => setEditing({ ...editing, lastName: event.target.value })} /></Field>
          <Field label="שיוך למשפחה"><input placeholder="לדוגמה: משפחת כהן" value={editing.familyName ?? ""} onChange={(event) => setEditing({ ...editing, familyName: event.target.value })} /></Field>
          <Field label="קבוצה"><input placeholder="לדוגמה: עבודה, צבא או חברי ילדות" value={editing.groupName ?? ""} onChange={(event) => setEditing({ ...editing, groupName: event.target.value })} /></Field>
          <Field label="צד"><select value={editing.side} onChange={(event) => setEditing({ ...editing, side: event.target.value as Guest["side"] })}><option value="Groom">צד החתן</option><option value="Bride">צד הכלה</option><option value="Mutual">משותפים</option></select></Field>
          <Field label="קשר"><input placeholder="משפחה, עבודה, חברים…" value={editing.relationship ?? ""} onChange={(event) => setEditing({ ...editing, relationship: event.target.value })} /></Field>
          <Field label="טלפון"><input dir="ltr" type="tel" value={editing.phone ?? ""} onChange={(event) => setEditing({ ...editing, phone: event.target.value })} /></Field>
          <Field label="אימייל"><input dir="ltr" type="email" value={editing.email ?? ""} onChange={(event) => setEditing({ ...editing, email: event.target.value })} /></Field>
          <Field label="סטטוס RSVP"><select value={editing.rsvpStatus} onChange={(event) => setEditing({ ...editing, rsvpStatus: event.target.value as Guest["rsvpStatus"] })}><option value="Not contacted">טרם פנינו</option><option value="Invitation sent">הזמנה נשלחה</option><option value="Pending">ממתינים</option><option value="Confirmed">אישרו</option><option value="Declined">לא מגיעים</option></select></Field>
          <Field label="מספר מוזמנים" required><input required type="number" min="0" value={editing.numberInvited ?? 0} onChange={(event) => setEditing({ ...editing, numberInvited: Number(event.target.value) })} /></Field>
          <Field label="מספר מאושרים"><input type="number" min="0" max={editing.numberInvited ?? undefined} value={editing.numberConfirmed ?? 0} onChange={(event) => setEditing({ ...editing, numberConfirmed: Number(event.target.value) })} /></Field>
          <Field label="מבוגרים"><input type="number" min="0" value={editing.adults ?? 0} onChange={(event) => setEditing({ ...editing, adults: Number(event.target.value) })} /></Field>
          <Field label="ילדים"><input type="number" min="0" value={editing.children ?? 0} onChange={(event) => setEditing({ ...editing, children: Number(event.target.value) })} /></Field>
          <Field label="מנה מיוחדת"><input placeholder="טבעוני, ללא גלוטן…" value={editing.specialMeal ?? ""} onChange={(event) => setEditing({ ...editing, specialMeal: event.target.value })} /></Field>
          <Field label="צרכי נגישות"><input value={editing.accessibilityNeeds ?? ""} onChange={(event) => setEditing({ ...editing, accessibilityNeeds: event.target.value })} /></Field>
          <Field label="מספר שולחן"><input value={editing.tableNumber ?? ""} onChange={(event) => setEditing({ ...editing, tableNumber: event.target.value })} /></Field>
          <Field label="הסעה"><select value={editing.transportNeeded ? "yes" : "no"} onChange={(event) => setEditing({ ...editing, transportNeeded: event.target.value === "yes" })}><option value="no">לא נדרשת</option><option value="yes">נדרשת הסעה</option></select></Field>
          <Field label="הערות" wide><textarea rows={3} value={editing.notes ?? ""} onChange={(event) => setEditing({ ...editing, notes: event.target.value })} /></Field>
        </FormShell> : null}
      </Modal>

      <Modal open={Boolean(importPreview)} onClose={() => setImportPreview(null)} title="בדיקת ייבוא Excel" description={importPreview ? `${importPreview.fileName} · ${importPreview.rows.length} רשומות תקינות` : ""} wide>
        {importPreview ? <div className="import-preview">
          {importPreview.errors.length ? <div className="soft-warning"><div><strong>{importPreview.errors.length} שורות לא ייובאו</strong><p>{importPreview.errors.slice(0, 5).join(" ")}{importPreview.errors.length > 5 ? " ועוד…" : ""}</p></div></div> : null}
          {importPreview.rows.length ? <div className="table-wrap"><table><thead><tr><th>שם</th><th>משפחה</th><th>קבוצה</th><th>צד</th></tr></thead><tbody>{importPreview.rows.slice(0, 8).map((row, index) => <tr key={`${String(row.firstName)}-${index}`}><td>{String(row.firstName)} {String(row.lastName || "")}</td><td>{String(row.familyName || "—")}</td><td>{String(row.groupName || "—")}</td><td>{SIDE_LABELS[String(row.side)]}</td></tr>)}</tbody></table></div> : <EmptyState title="אין רשומות תקינות לייבוא" description="בדקו את כותרות העמודות והורידו את התבנית לדוגמה." />}
          <div className="form-actions"><Button variant="ghost" onClick={() => setImportPreview(null)}>ביטול</Button><Button disabled={!importPreview.rows.length || actions.saving} icon={FileUp} onClick={async () => { await actions.importGuests(importPreview.rows); setImportPreview(null); }}>{actions.saving ? "מייבא…" : `ייבוא ${importPreview.rows.length} רשומות`}</Button></div>
        </div> : null}
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} title="למחוק את האורחים?" description={`הרשומה של ${deleting?.firstName ?? "האורחים"} תוסר לצמיתות.`} onCancel={() => setDeleting(null)} busy={actions.saving} onConfirm={async () => { if (deleting) await actions.remove("guests", deleting.id); setDeleting(null); }} />
      <ConfirmDialog open={bulkConfirm} title={`למחוק ${selected.length} רשומות?`} description="כל האורחים שנבחרו יוסרו לצמיתות." onCancel={() => setBulkConfirm(false)} busy={actions.saving} onConfirm={() => void deleteSelected()} />
    </div>
  );
}
