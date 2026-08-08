"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  AlertTriangle, BadgeCheck, Calculator, CheckCircle2, ChevronLeft,
  CircleHelp, MapPin, Plus, Star, Trash2,
} from "lucide-react";
import type { Venue, VenueChecklistItem, VenueFee } from "../lib/domain";
import {
  effectiveVenuePrice, formatMoney, venueMandatoryFees, venueOverallScore, venueTotalCost,
} from "../lib/calculations";
import type { CrudActions } from "./module-types";
import {
  Button, ConfirmDialog, EmptyState, ExportButton, Field, FormShell, Modal,
  Money, MoneyInput, PageHeader, Progress, SearchBox, StatusBadge, Toolbar,
} from "./ui";

const EMPTY_VENUE: Partial<Venue> = {
  name: "", city: "", address: "", contactPerson: "", phone: "", email: "", website: "",
  minimumGuests: 0, maximumGuests: 0, pricePerGuestAgorot: 0, minimumCommitment: 0,
  supplierMealPriceAgorot: 0, childMealPriceAgorot: 0, vatIncluded: false,
  ratingPrice: 0, ratingFood: 0, ratingService: 0, ratingLocation: 0, ratingParking: 0,
  ratingAppearance: 0, ratingAccessibility: 0, ratingWinter: 0, ratingContract: 0,
  ratingValue: 0, isFavorite: false, status: "Evaluating", notes: "",
};

const RATING_FIELDS: Array<[keyof Venue, string]> = [
  ["ratingPrice", "מחיר"], ["ratingFood", "אוכל"], ["ratingService", "שירות"],
  ["ratingLocation", "מיקום"], ["ratingParking", "חניה"], ["ratingAppearance", "נראות"],
  ["ratingAccessibility", "נגישות"], ["ratingWinter", "התאמה לחורף"],
  ["ratingContract", "גמישות חוזית"], ["ratingValue", "תמורה למחיר"],
];

export function VenuesModule({
  venues, fees, checklistItems, estimatedGuests, actions,
}: {
  venues: Venue[];
  fees: VenueFee[];
  checklistItems: VenueChecklistItem[];
  estimatedGuests: number;
  actions: CrudActions;
}) {
  const [search, setSearch] = useState("");
  const [priceFilter, setPriceFilter] = useState("all");
  const [editing, setEditing] = useState<Partial<Venue> | null>(null);
  const [details, setDetails] = useState<Venue | null>(null);
  const [detailTab, setDetailTab] = useState<"overview" | "costs" | "checklist" | "ratings">("overview");
  const [deleting, setDeleting] = useState<Venue | null>(null);
  const [newFee, setNewFee] = useState<Partial<VenueFee>>({ name: "", amountAgorot: 0, mandatory: true, notes: "" });
  const targetAgorot = 27_000;

  const filtered = useMemo(() => venues.filter((venue) => {
    const match = `${venue.name} ${venue.city}`.toLocaleLowerCase("he").includes(search.toLocaleLowerCase("he"));
    const effective = effectiveVenuePrice(venue, fees, estimatedGuests);
    return match && (priceFilter === "all" || (priceFilter === "target" ? effective > 0 && effective <= targetAgorot : effective > targetAgorot));
  }), [estimatedGuests, fees, priceFilter, search, venues]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    if (editing.id) await actions.update("venues", editing.id, editing as Record<string, unknown>);
    else await actions.create("venues", editing as Record<string, unknown>);
    setEditing(null);
  };

  const saveFee = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!details || !newFee.name) return;
    await actions.create("venueFees", { ...newFee, venueId: details.id });
    setNewFee({ name: "", amountAgorot: 0, mandatory: true, notes: "" });
  };

  const markFavorite = async (venue: Venue) => {
    for (const candidate of venues.filter((candidate) => candidate.isFavorite && candidate.id !== venue.id)) {
      await actions.update("venues", candidate.id, { isFavorite: false });
    }
    await actions.update("venues", venue.id, { isFavorite: true });
  };

  const detailFees = details ? fees.filter((fee) => fee.venueId === details.id) : [];
  const detailChecklist = details ? checklistItems.filter((item) => item.venueId === details.id) : [];
  const sections = [...new Set(detailChecklist.map((item) => item.section))];
  const checklistCompletion = detailChecklist.length ? detailChecklist.filter((item) => item.completed).length / detailChecklist.length * 100 : 0;

  return (
    <div className="page-stack venue-page">
      <PageHeader eyebrow="השוואת אולמות" title="המחיר שעל הדף הוא רק ההתחלה" description="משווים הצעה מלאה, עלויות חובה והתאמה אמיתית — כדי לבחור בביטחון.">
        <ExportButton entity="venues" />
        <Button icon={Plus} onClick={() => setEditing({ ...EMPTY_VENUE })}>הוספת אולם</Button>
      </PageHeader>

      <section className="venue-rule-banner">
        <span className="rule-icon"><Calculator size={22} /></span>
        <div><strong>המספר שחשוב באמת: מחיר אפקטיבי לאורח</strong><p>מחיר המנה × התחייבות מינימום + כל תוספות החובה, חלקי {estimatedGuests} אורחים משוערים.</p></div>
        <span className="target-pill">יעד: עד ₪270</span>
      </section>

      <Toolbar>
        <SearchBox value={search} onChange={setSearch} placeholder="חיפוש אולם או עיר" />
        <select value={priceFilter} onChange={(event) => setPriceFilter(event.target.value)}><option value="all">כל טווחי המחיר</option><option value="target">בתוך היעד</option><option value="above">מעל היעד</option></select>
        <span className="toolbar-summary">{venues.length} אולמות · {venues.filter((venue) => venue.pricePerGuestAgorot > 0).length} עם הצעה</span>
      </Toolbar>

      {filtered.length ? <section className="venue-grid">
        {filtered.map((venue) => {
          const mandatory = venueMandatoryFees(venue.id, fees);
          const total = venueTotalCost(venue, fees);
          const effective = effectiveVenuePrice(venue, fees, estimatedGuests);
          const venueChecklist = checklistItems.filter((item) => item.venueId === venue.id);
          const completion = venueChecklist.length ? venueChecklist.filter((item) => item.completed).length / venueChecklist.length * 100 : 0;
          const score = venueOverallScore(venue);
          return <article className={`venue-card ${venue.isFavorite ? "venue-card-favorite" : ""}`} key={venue.id}>
            {venue.isFavorite ? <span className="favorite-ribbon"><Star size={13} fill="currentColor" /> המועדף כרגע</span> : null}
            <header>
              <div className="venue-monogram">{venue.name.slice(0, 1)}</div>
              <div><h2>{venue.name}</h2><p><MapPin size={14} />{venue.city || "מיקום טרם הוזן"}</p></div>
              <StatusBadge value={venue.status} />
            </header>
            <div className="venue-price-comparison">
              <div><span>מפורסם לאורח</span><strong>{venue.pricePerGuestAgorot ? <Money value={venue.pricePerGuestAgorot} /> : "—"}</strong><small>{venue.pricePerGuestAgorot ? `מינימום ${venue.minimumCommitment || "—"} אורחים` : "מחיר טרם הוזן"}</small></div>
              <ChevronLeft size={20} />
              <div className="effective-price"><span>אפקטיבי לאורח</span><strong>{effective ? <Money value={effective} /> : "—"}</strong><small>{mandatory ? `כולל ${formatMoney(mandatory)} תוספות חובה` : "הוסיפו עלויות חובה"}</small></div>
            </div>
            {effective > targetAgorot ? <div className="price-warning"><AlertTriangle size={15} />₪{Math.round((effective - targetAgorot) / 100)} מעל היעד לאורח</div> : effective ? <div className="price-success"><BadgeCheck size={15} />עומד ביעד המחיר</div> : <div className="price-neutral"><CircleHelp size={15} />נדרשים מחיר והתחייבות לחישוב</div>}
            <div className="venue-metrics">
              <div><span>עלות כוללת</span><strong>{total ? formatMoney(total, true) : "—"}</strong></div>
              <div><span>ציון כללי</span><strong>{score ? score.toFixed(1) : "—"} <Star size={13} fill={score ? "currentColor" : "none"} /></strong></div>
              <div><span>שאלון</span><strong>{Math.round(completion)}%</strong></div>
            </div>
            <Progress value={completion} />
            <footer>
              <Button variant="ghost" onClick={() => { setDetails(venue); setDetailTab("overview"); }}>פתיחת כרטיס מלא</Button>
              <button className="text-action" onClick={() => setEditing({ ...venue })}>עריכה</button>
              {!venue.isFavorite ? <button className="text-action" onClick={() => void markFavorite(venue)}>סימון כמועדף</button> : null}
              <button className="delete-icon" aria-label={`מחיקת ${venue.name}`} onClick={() => setDeleting(venue)}><Trash2 size={16} /></button>
            </footer>
          </article>;
        })}
      </section> : <EmptyState title="אין אולמות מתאימים לסינון" description={venues.length ? "נסו טווח מחיר אחר או חיפוש רחב יותר." : "הוסיפו את האולם הראשון וקבלו מיד חישוב מחיר אפקטיבי."} action={() => setEditing({ ...EMPTY_VENUE })} actionLabel="הוספת אולם ראשון" />}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? "עריכת אולם" : "הוספת אולם"} description="הזינו את נתוני ההצעה כפי שהם מופיעים במסמך." wide>
        {editing ? <FormShell onSubmit={submit} onCancel={() => setEditing(null)} busy={actions.saving}>
          <Field label="שם האולם" required><input required value={editing.name ?? ""} onChange={(event) => setEditing({ ...editing, name: event.target.value })} /></Field>
          <Field label="עיר"><input value={editing.city ?? ""} onChange={(event) => setEditing({ ...editing, city: event.target.value })} /></Field>
          <Field label="כתובת"><input value={editing.address ?? ""} onChange={(event) => setEditing({ ...editing, address: event.target.value })} /></Field>
          <Field label="איש קשר"><input value={editing.contactPerson ?? ""} onChange={(event) => setEditing({ ...editing, contactPerson: event.target.value })} /></Field>
          <Field label="טלפון"><input dir="ltr" type="tel" value={editing.phone ?? ""} onChange={(event) => setEditing({ ...editing, phone: event.target.value })} /></Field>
          <Field label="אימייל"><input dir="ltr" type="email" value={editing.email ?? ""} onChange={(event) => setEditing({ ...editing, email: event.target.value })} /></Field>
          <Field label="אתר"><input dir="ltr" type="url" value={editing.website ?? ""} onChange={(event) => setEditing({ ...editing, website: event.target.value })} /></Field>
          <Field label="סטטוס"><select value={editing.status ?? "Evaluating"} onChange={(event) => setEditing({ ...editing, status: event.target.value })}><option value="Evaluating">בהשוואה</option><option value="Meeting scheduled">פגישה נקבעה</option><option value="Quote received">הצעה התקבלה</option><option value="Negotiating">משא ומתן</option><option value="Booked">נסגר</option><option value="Rejected">נפסל</option></select></Field>
          <Field label="מינימום אורחים"><input type="number" min="0" value={editing.minimumGuests ?? 0} onChange={(event) => setEditing({ ...editing, minimumGuests: Number(event.target.value) })} /></Field>
          <Field label="מקסימום אורחים"><input type="number" min="0" value={editing.maximumGuests ?? 0} onChange={(event) => setEditing({ ...editing, maximumGuests: Number(event.target.value) })} /></Field>
          <Field label="מחיר מפורסם לאורח"><MoneyInput value={editing.pricePerGuestAgorot ?? 0} onChange={(value) => setEditing({ ...editing, pricePerGuestAgorot: value })} /></Field>
          <Field label="התחייבות מינימום"><input type="number" min="0" value={editing.minimumCommitment ?? 0} onChange={(event) => setEditing({ ...editing, minimumCommitment: Number(event.target.value) })} /></Field>
          <Field label="מחיר מנת ספק"><MoneyInput value={editing.supplierMealPriceAgorot ?? 0} onChange={(value) => setEditing({ ...editing, supplierMealPriceAgorot: value })} /></Field>
          <Field label="מחיר מנת ילד"><MoneyInput value={editing.childMealPriceAgorot ?? 0} onChange={(value) => setEditing({ ...editing, childMealPriceAgorot: value })} /></Field>
          <Field label="מע״מ"><select value={editing.vatIncluded ? "yes" : "no"} onChange={(event) => setEditing({ ...editing, vatIncluded: event.target.value === "yes" })}><option value="no">לא ידוע / לא כלול</option><option value="yes">כלול במחיר</option></select></Field>
          <Field label="מועדף"><select value={editing.isFavorite ? "yes" : "no"} onChange={(event) => setEditing({ ...editing, isFavorite: event.target.value === "yes" })}><option value="no">לא</option><option value="yes">כן</option></select></Field>
          <Field label="הערות" wide><textarea rows={3} value={editing.notes ?? ""} onChange={(event) => setEditing({ ...editing, notes: event.target.value })} /></Field>
        </FormShell> : null}
      </Modal>

      <Modal open={Boolean(details)} onClose={() => setDetails(null)} title={details?.name ?? "כרטיס אולם"} description={details ? `${details.city || "ללא מיקום"} · ${estimatedGuests} אורחים משוערים` : undefined} wide>
        {details ? <div className="venue-detail">
          <div className="detail-tabs">
            <button className={detailTab === "overview" ? "active" : ""} onClick={() => setDetailTab("overview")}>תקציר</button>
            <button className={detailTab === "costs" ? "active" : ""} onClick={() => setDetailTab("costs")}>עלויות</button>
            <button className={detailTab === "checklist" ? "active" : ""} onClick={() => setDetailTab("checklist")}>שאלון {Math.round(checklistCompletion)}%</button>
            <button className={detailTab === "ratings" ? "active" : ""} onClick={() => setDetailTab("ratings")}>ציונים</button>
          </div>
          {detailTab === "overview" ? <div className="detail-overview">
            <div className="real-price-card"><span>מחיר מפורסם</span><strong>{details.pricePerGuestAgorot ? <Money value={details.pricePerGuestAgorot} /> : "טרם הוזן"}</strong><small>× {details.minimumCommitment || "—"} התחייבות</small></div>
            <div className="real-price-plus">+</div>
            <div className="real-price-card"><span>תוספות חובה</span><strong><Money value={venueMandatoryFees(details.id, fees)} /></strong><small>{detailFees.filter((fee) => fee.mandatory).length} סעיפים</small></div>
            <div className="real-price-equals">=</div>
            <div className="real-price-card highlight"><span>מחיר אפקטיבי</span><strong>{details.pricePerGuestAgorot ? <Money value={effectiveVenuePrice(details, fees, estimatedGuests)} /> : "—"}</strong><small>לאורח, לפי {estimatedGuests} איש</small></div>
            <div className="detail-note"><strong>למה המספר שונה?</strong><p>WeddingOS מחבר את התחייבות המינימום ואת כל העלויות שסומנו כחובה. כך הצעת ₪259 לא נראית זולה כשהמחיר האמיתי הוא ₪284.</p></div>
            <div className="contact-grid"><div><span>איש קשר</span><strong>{details.contactPerson || "—"}</strong></div><div><span>טלפון</span><strong dir="ltr">{details.phone || "—"}</strong></div><div><span>קיבולת</span><strong>{details.minimumGuests || "—"}–{details.maximumGuests || "—"}</strong></div><div><span>מע״מ</span><strong>{details.vatIncluded ? "כלול" : "לא ידוע"}</strong></div></div>
          </div> : null}
          {detailTab === "costs" ? <div className="cost-detail">
            <div className="cost-summary"><div><span>עלות בסיס</span><strong><Money value={details.pricePerGuestAgorot * details.minimumCommitment} /></strong></div><div><span>חובה</span><strong><Money value={venueMandatoryFees(details.id, fees)} /></strong></div><div><span>סה״כ משוער</span><strong><Money value={venueTotalCost(details, fees)} /></strong></div></div>
            <div className="fee-list">{detailFees.map((fee) => <div key={fee.id}><span><strong>{fee.name}</strong><small>{fee.mandatory ? "חובה" : "אופציונלי"}{fee.notes ? ` · ${fee.notes}` : ""}</small></span><Money value={fee.amountAgorot} /><button aria-label="מחיקת עלות" onClick={() => void actions.remove("venueFees", fee.id)}><Trash2 size={15} /></button></div>)}</div>
            {!detailFees.length ? <p className="panel-empty">עדיין לא נוספו עלויות. הוסיפו כל סעיף מההצעה — גם אם הוא אפס.</p> : null}
            <form className="inline-add-form" onSubmit={saveFee}>
              <input required placeholder="שם העלות (למשל: הגברה)" value={newFee.name ?? ""} onChange={(event) => setNewFee({ ...newFee, name: event.target.value })} />
              <MoneyInput value={newFee.amountAgorot ?? 0} onChange={(value) => setNewFee({ ...newFee, amountAgorot: value })} />
              <select value={newFee.mandatory ? "yes" : "no"} onChange={(event) => setNewFee({ ...newFee, mandatory: event.target.value === "yes" })}><option value="yes">עלות חובה</option><option value="no">אופציונלית</option></select>
              <Button type="submit" icon={Plus}>הוספה</Button>
            </form>
          </div> : null}
          {detailTab === "checklist" ? <div className="checklist-detail">
            <Progress value={checklistCompletion} label={`${detailChecklist.filter((item) => item.completed).length} מתוך ${detailChecklist.length} שאלות הושלמו`} />
            {sections.map((section) => <section className="checklist-section" key={section}><h3>{section}</h3>{detailChecklist.filter((item) => item.section === section).map((item) => <label key={item.id} className={item.completed ? "completed" : ""}>
              <button type="button" aria-label="סימון שאלה" onClick={() => void actions.update("venueChecklistItems", item.id, { completed: !item.completed, answer: item.answer })}>{item.completed ? <CheckCircle2 size={18} /> : <span />}</button>
              <span>{item.label}</span>
              <input placeholder="תשובה / הערה" defaultValue={item.answer} onBlur={(event) => { if (event.target.value !== item.answer) void actions.update("venueChecklistItems", item.id, { answer: event.target.value, completed: Boolean(event.target.value) }); }} />
            </label>)}</section>)}
          </div> : null}
          {detailTab === "ratings" ? <div className="ratings-detail">
            <div className="score-hero"><span>ציון משוקלל</span><strong>{venueOverallScore(details) ? venueOverallScore(details).toFixed(1) : "—"}</strong><small>מתוך 5</small></div>
            <div className="ratings-grid">{RATING_FIELDS.map(([field, label]) => <label key={field}><span>{label}</span><select value={Number(details[field]) || 0} onChange={async (event) => { const value = Number(event.target.value); await actions.update("venues", details.id, { [field]: value }); setDetails({ ...details, [field]: value }); }}><option value="0">טרם דורג</option>{[1,2,3,4,5].map((value) => <option key={value} value={value}>{value} / 5</option>)}</select></label>)}</div>
          </div> : null}
        </div> : null}
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} title="למחוק את האולם?" description={`${deleting?.name ?? "האולם"}, העלויות והשאלון שלו יוסרו לצמיתות.`} onCancel={() => setDeleting(null)} busy={actions.saving} onConfirm={async () => { if (deleting) await actions.remove("venues", deleting.id); setDeleting(null); }} />
    </div>
  );
}
