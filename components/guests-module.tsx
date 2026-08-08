"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { FileUp, Plus, Trash2, UserRoundCheck, UsersRound } from "lucide-react";
import type { Guest } from "../lib/domain";
import type { CrudActions } from "./module-types";
import {
  Button, ConfirmDialog, EmptyState, ExportButton, Field, FormShell, Modal,
  PageHeader, Progress, SearchBox, StatCard, StatusBadge, TableActions, Toolbar,
} from "./ui";

const EMPTY_GUEST: Partial<Guest> = {
  firstName: "", lastName: "", groupName: "", side: "Mutual", relationship: "",
  phone: "", email: "", numberInvited: 1, numberConfirmed: 0,
  rsvpStatus: "Not contacted", adults: 1, children: 0, specialMeal: "",
  accessibilityNeeds: "", transportNeeded: false, notes: "", tableNumber: "",
};

const SIDE_LABELS: Record<string, string> = { Groom: "צד החתן", Bride: "צד הכלה", Mutual: "משותפים" };

export function GuestsModule({ guests, actions }: { guests: Guest[]; actions: CrudActions }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [side, setSide] = useState("all");
  const [sort, setSort] = useState("name");
  const [editing, setEditing] = useState<Partial<Guest> | null>(null);
  const [deleting, setDeleting] = useState<Guest | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkConfirm, setBulkConfirm] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("he");
    return guests
      .filter((guest) => !query || `${guest.firstName} ${guest.lastName} ${guest.groupName} ${guest.phone}`.toLocaleLowerCase("he").includes(query))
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

  const importCsv = async (file?: File) => {
    if (!file) return;
    const text = await file.text();
    const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return;
    const parse = (line: string) => line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((value) => value.trim().replace(/^"|"$/g, "").replaceAll('""', '"'));
    const headers = parse(lines[0]).map((header) => header.toLowerCase());
    const aliases: Record<string, keyof Guest> = {
      firstname: "firstName", "שם פרטי": "firstName", lastname: "lastName", "שם משפחה": "lastName",
      groupname: "groupName", "משפחה/קבוצה": "groupName", phone: "phone", "טלפון": "phone",
      email: "email", "אימייל": "email", side: "side", "צד": "side",
      numberinvited: "numberInvited", "מוזמנים": "numberInvited", notes: "notes", "הערות": "notes",
    };
    for (const line of lines.slice(1)) {
      const values = parse(line);
      const payload: Record<string, unknown> = { ...EMPTY_GUEST };
      headers.forEach((header, index) => {
        const key = aliases[header.replaceAll(" ", "")] ?? aliases[header];
        if (!key) return;
        payload[key] = ["numberInvited", "numberConfirmed", "adults", "children"].includes(key) ? Number(values[index] || 0) : values[index];
      });
      if (payload.firstName) await actions.create("guests", payload);
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const deleteSelected = async () => {
    for (const guestId of selected) await actions.remove("guests", guestId);
    setSelected([]);
    setBulkConfirm(false);
  };

  return (
    <div className="page-stack">
      <PageHeader eyebrow="רשימת האורחים" title="מי חוגג איתנו?" description="משפחות, אישורי הגעה, צרכים מיוחדים וכל פרט שחשוב לזכור.">
        <input ref={fileRef} hidden type="file" accept=".csv,text/csv" onChange={(event) => void importCsv(event.target.files?.[0])} />
        <Button variant="secondary" icon={FileUp} onClick={() => fileRef.current?.click()}>יבוא CSV</Button>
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
                  <td><div className="name-cell"><span>{guest.firstName.slice(0, 1)}{guest.lastName.slice(0, 1)}</span><div><strong>{guest.firstName} {guest.lastName}</strong><small>{guest.groupName || "ללא קבוצה"}</small></div></div></td>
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
          <Field label="משפחה / קבוצה"><input placeholder="לדוגמה: משפחת כהן" value={editing.groupName ?? ""} onChange={(event) => setEditing({ ...editing, groupName: event.target.value })} /></Field>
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

      <ConfirmDialog open={Boolean(deleting)} title="למחוק את האורחים?" description={`הרשומה של ${deleting?.firstName ?? "האורחים"} תוסר לצמיתות.`} onCancel={() => setDeleting(null)} busy={actions.saving} onConfirm={async () => { if (deleting) await actions.remove("guests", deleting.id); setDeleting(null); }} />
      <ConfirmDialog open={bulkConfirm} title={`למחוק ${selected.length} רשומות?`} description="כל האורחים שנבחרו יוסרו לצמיתות." onCancel={() => setBulkConfirm(false)} busy={actions.saving} onConfirm={() => void deleteSelected()} />
    </div>
  );
}

