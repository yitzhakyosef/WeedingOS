import "server-only";

import { isoToDisplayDate } from "../calculations";
import { DEMO_VENUES, DEMO_WEDDING_ID, VENUE_CHECKLIST_TEMPLATE } from "../seed";
import { DOCUMENT_BUCKET, getSupabaseAdmin } from "./supabase";

type SupabaseAdmin = ReturnType<typeof getSupabaseAdmin>;
type EntityConfig = {
  table: string;
  fields: Record<string, string>;
  required: string[];
  titleField: string;
  booleanFields?: string[];
  numericFields?: string[];
  dateFields?: string[];
};

const nowIso = () => new Date().toISOString();
const id = () => crypto.randomUUID();

const ENTITY_CONFIG: Record<string, EntityConfig> = {
  guests: {
    table: "guests", titleField: "firstName", required: ["firstName"],
    booleanFields: ["transportNeeded"], numericFields: ["numberInvited", "numberConfirmed", "adults", "children"],
    fields: {
      familyName: "family_name", groupName: "group_name", firstName: "first_name", lastName: "last_name",
      side: "side", relationship: "relationship", phone: "phone", email: "email",
      numberInvited: "number_invited", numberConfirmed: "number_confirmed", rsvpStatus: "rsvp_status",
      adults: "adults", children: "children", specialMeal: "special_meal",
      accessibilityNeeds: "accessibility_needs", transportNeeded: "transport_needed",
      notes: "notes", tableNumber: "table_number",
    },
  },
  venues: {
    table: "venues", titleField: "name", required: ["name"], booleanFields: ["vatIncluded", "isFavorite"],
    numericFields: ["minimumGuests", "maximumGuests", "pricePerGuestAgorot", "minimumCommitment", "supplierMealPriceAgorot", "childMealPriceAgorot", "ratingPrice", "ratingFood", "ratingService", "ratingLocation", "ratingParking", "ratingAppearance", "ratingAccessibility", "ratingWinter", "ratingContract", "ratingValue"],
    fields: {
      name: "name", city: "city", address: "address", contactPerson: "contact_person", phone: "phone", email: "email",
      website: "website", minimumGuests: "minimum_guests", maximumGuests: "maximum_guests",
      pricePerGuestAgorot: "price_per_guest_agorot", minimumCommitment: "minimum_commitment",
      supplierMealPriceAgorot: "supplier_meal_price_agorot", childMealPriceAgorot: "child_meal_price_agorot",
      vatIncluded: "vat_included", ratingPrice: "rating_price", ratingFood: "rating_food", ratingService: "rating_service",
      ratingLocation: "rating_location", ratingParking: "rating_parking", ratingAppearance: "rating_appearance",
      ratingAccessibility: "rating_accessibility", ratingWinter: "rating_winter", ratingContract: "rating_contract",
      ratingValue: "rating_value", isFavorite: "is_favorite", status: "status", notes: "notes",
    },
  },
  venueFees: {
    table: "venue_fees", titleField: "name", required: ["venueId", "name"], booleanFields: ["mandatory"], numericFields: ["amountAgorot"],
    fields: { venueId: "venue_id", name: "name", amountAgorot: "amount_agorot", mandatory: "mandatory", notes: "notes" },
  },
  venueChecklistItems: {
    table: "venue_checklist_items", titleField: "label", required: ["venueId", "section", "label"], booleanFields: ["completed"],
    fields: { venueId: "venue_id", section: "section", label: "label", answer: "answer", completed: "completed" },
  },
  vendors: {
    table: "vendors", titleField: "vendorName", required: ["vendorName", "category"],
    numericFields: ["quotedPriceAgorot", "agreedPriceAgorot", "depositAgorot", "amountPaidAgorot", "rating"], dateFields: ["paymentDueDate"],
    fields: { vendorName: "vendor_name", category: "category", contactPerson: "contact_person", phone: "phone", email: "email", website: "website", quotedPriceAgorot: "quoted_price_agorot", agreedPriceAgorot: "agreed_price_agorot", depositAgorot: "deposit_agorot", amountPaidAgorot: "amount_paid_agorot", paymentDueDate: "payment_due_date", status: "status", rating: "rating", notes: "notes" },
  },
  budgetItems: {
    table: "budget_items", titleField: "description", required: ["category", "description"],
    numericFields: ["plannedAmountAgorot", "actualAmountAgorot", "paidAmountAgorot"], dateFields: ["dueDate"],
    fields: { category: "category", description: "description", plannedAmountAgorot: "planned_amount_agorot", actualAmountAgorot: "actual_amount_agorot", paidAmountAgorot: "paid_amount_agorot", vendorId: "vendor_id", vendorName: "vendor_name", dueDate: "due_date", notes: "notes" },
  },
  payments: {
    table: "payments", titleField: "description", required: ["description", "amountAgorot"], numericFields: ["amountAgorot"], dateFields: ["paymentDate", "dueDate"],
    fields: { vendorId: "vendor_id", vendorName: "vendor_name", description: "description", amountAgorot: "amount_agorot", paymentDate: "payment_date", dueDate: "due_date", paymentMethod: "payment_method", status: "status", receiptDocumentId: "receipt_document_id", notes: "notes" },
  },
  tasks: {
    table: "tasks", titleField: "title", required: ["title"], dateFields: ["dueDate"],
    fields: { title: "title", category: "category", description: "description", assignedTo: "assigned_to", priority: "priority", dueDate: "due_date", status: "status", linkedVendorId: "linked_vendor_id", linkedVenueId: "linked_venue_id", notes: "notes" },
  },
  eventDates: {
    table: "event_dates", titleField: "title", required: ["title", "startDate"], dateFields: ["startDate", "endDate"],
    fields: { title: "title", type: "type", startDate: "start_date", endDate: "end_date", startTime: "start_time", location: "location", linkedVendorId: "linked_vendor_id", linkedVenueId: "linked_venue_id", notes: "notes" },
  },
  notes: {
    table: "notes", titleField: "title", required: ["title"], booleanFields: ["pinned"],
    fields: { title: "title", category: "category", body: "body", pinned: "pinned" },
  },
  decisions: {
    table: "decisions", titleField: "title", required: ["title"], dateFields: ["deadline"],
    fields: { title: "title", deadline: "deadline", status: "status", notes: "notes", finalOptionId: "final_option_id" },
  },
  documents: {
    table: "documents", titleField: "title", required: ["title"],
    fields: { title: "title", type: "type", linkedVendorId: "linked_vendor_id", linkedVenueId: "linked_venue_id", notes: "notes" },
  },
};

const ENTITY_LABELS: Record<string, string> = {
  guests: "אורח", venues: "אולם", venueFees: "עלות אולם", venueChecklistItems: "פריט שאלון",
  vendors: "ספק", budgetItems: "סעיף תקציב", payments: "תשלום", tasks: "משימה",
  eventDates: "תאריך", notes: "פתק", decisions: "החלטה", documents: "מסמך",
};

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function error(message: string, status = 400) { return json({ error: message }, status); }

function camelCase(value: string) {
  return value.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

function serializeRow(row: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(row).map(([key, value]) => [camelCase(key), value ?? ""]));
}

function normalizeValue(config: EntityConfig, key: string, value: unknown) {
  if (config.booleanFields?.includes(key)) return Boolean(value);
  if (config.numericFields?.includes(key)) {
    const parsed = Number(value ?? 0);
    if (!Number.isFinite(parsed) || parsed < 0) throw new Error("יש להזין מספר חיובי");
    return Math.round(parsed);
  }
  if (config.dateFields?.includes(key)) return value ? String(value) : null;
  return typeof value === "string" ? value.trim() : value ?? "";
}

function validatePayload(config: EntityConfig, body: Record<string, unknown>) {
  for (const field of config.required) {
    if (body[field] === undefined || body[field] === null || body[field] === "") throw new Error("נא למלא את כל שדות החובה");
  }
}

function throwIfError(result: { error: { message: string } | null }) {
  if (result.error) throw new Error(result.error.message);
}

async function currentWeddingId(db: SupabaseAdmin) {
  const result = await db.from("weddings").select("id").order("created_at", { ascending: true }).limit(1).maybeSingle();
  throwIfError(result);
  if (!result.data) throw new Error("לא נמצא אירוע פעיל");
  return String(result.data.id);
}

async function activity(db: SupabaseAdmin, weddingId: string, entity: string, entityId: string, action: string, summary: string) {
  const result = await db.from("activity_log").insert({ id: id(), wedding_id: weddingId, entity_type: entity, entity_id: entityId, action, summary, created_at: nowIso() });
  throwIfError(result);
}

async function seedIfNeeded(db: SupabaseAdmin) {
  const existing = await db.from("weddings").select("id").limit(1).maybeSingle();
  throwIfError(existing);
  if (existing.data) return;
  const timestamp = nowIso();
  throwIfError(await db.from("weddings").insert({ id: DEMO_WEDDING_ID, name: "החתונה שלנו", date_start: "2027-03-07", date_end: "2027-03-11", expected_guests: 300, budget_agorot: 0, currency: "ILS", language: "he", created_at: timestamp, updated_at: timestamp }));
  throwIfError(await db.from("venues").insert(DEMO_VENUES.map((venue) => ({ id: venue.id, wedding_id: DEMO_WEDDING_ID, name: venue.name, city: venue.city, is_favorite: Boolean(venue.favorite), status: "Evaluating", notes: "מחירים ופרטי הצעה טרם הוזנו — נתון התחלתי בלבד.", created_at: timestamp, updated_at: timestamp }))));
  throwIfError(await db.from("guests").insert({ id: "guest-demo-cohen", wedding_id: DEMO_WEDDING_ID, family_name: "משפחת כהן", group_name: "חברים", first_name: "משפחת", last_name: "כהן", side: "Mutual", relationship: "חברים", number_invited: 5, number_confirmed: 0, rsvp_status: "Not contacted", adults: 4, children: 1, created_at: timestamp, updated_at: timestamp }));
  throwIfError(await db.from("tasks").insert([
    { id: "task-demo-venue", wedding_id: DEMO_WEDDING_ID, title: "לתאם ביקורים באולמות", category: "Venue", description: "לתאם מועדים עם ארבעת האולמות שברשימה.", assigned_to: "שנינו", priority: "High", due_date: "2026-08-16", status: "In Progress", created_at: timestamp, updated_at: timestamp },
    { id: "task-demo-budget", wedding_id: DEMO_WEDDING_ID, title: "להגדיר מסגרת תקציב", category: "Budget", description: "לקבוע סכום יעד לפני קבלת החלטות מחייבות.", assigned_to: "שנינו", priority: "Critical", due_date: "2026-08-12", status: "To Do", created_at: timestamp, updated_at: timestamp },
  ]));
  throwIfError(await db.from("decisions").insert({ id: "decision-demo-venue", wedding_id: DEMO_WEDDING_ID, title: "בחירת אולם", deadline: "2026-09-15", status: "Open", notes: "להשוות מחיר אפקטיבי, התאמה לחורף וגמישות חוזית.", created_at: timestamp, updated_at: timestamp }));
  throwIfError(await db.from("decision_options").insert(DEMO_VENUES.map((venue) => ({ id: `option-${venue.id}`, decision_id: "decision-demo-venue", label: `${venue.name}${venue.city ? ` — ${venue.city}` : ""}`, notes: "", selected: false, created_at: timestamp, updated_at: timestamp }))));
  throwIfError(await db.from("notes").insert({ id: "note-demo-focus", wedding_id: DEMO_WEDDING_ID, title: "הפוקוס השבועי", category: "General", body: "לסגור ביקורים באולמות ולהתחיל לבנות מסגרת תקציב ראשונית.", pinned: true, created_at: timestamp, updated_at: timestamp }));
  throwIfError(await db.from("event_dates").insert({ id: "date-demo-window", wedding_id: DEMO_WEDDING_ID, title: "חלון תאריכי החתונה", type: "Wedding", start_date: "2027-03-07", end_date: "2027-03-11", start_time: "", location: "", notes: "התאריך הסופי טרם נבחר.", created_at: timestamp, updated_at: timestamp }));
  await activity(db, DEMO_WEDDING_ID, "wedding", DEMO_WEDDING_ID, "created", "מרחב WeddingOS הוכן לתכנון");
}

async function ensureVenueChecklists(db: SupabaseAdmin, weddingId: string) {
  const [venues, existing] = await Promise.all([
    db.from("venues").select("id").eq("wedding_id", weddingId),
    db.from("venue_checklist_items").select("venue_id").eq("wedding_id", weddingId),
  ]);
  throwIfError(venues); throwIfError(existing);
  const existingIds = new Set((existing.data ?? []).map((row) => String(row.venue_id)));
  const timestamp = nowIso();
  const rows = (venues.data ?? []).filter((venue) => !existingIds.has(String(venue.id))).flatMap((venue) =>
    VENUE_CHECKLIST_TEMPLATE.map(([section, label]) => ({ id: id(), wedding_id: weddingId, venue_id: venue.id, section, label, answer: "", completed: false, created_at: timestamp, updated_at: timestamp })),
  );
  if (rows.length) throwIfError(await db.from("venue_checklist_items").insert(rows));
}

async function createEntity(db: SupabaseAdmin, entity: string, body: Record<string, unknown>) {
  const config = ENTITY_CONFIG[entity];
  if (!config) throw new Error("סוג הרשומה אינו נתמך");
  validatePayload(config, body);
  const weddingId = await currentWeddingId(db);
  const entityId = id();
  const timestamp = nowIso();
  const row: Record<string, unknown> = { id: entityId, wedding_id: weddingId, created_at: timestamp, updated_at: timestamp };
  Object.entries(config.fields).forEach(([key, column]) => { if (body[key] !== undefined) row[column] = normalizeValue(config, key, body[key]); });
  const result = await db.from(config.table).insert(row).select().single();
  throwIfError(result);
  if (entity === "venues") await ensureVenueChecklists(db, weddingId);
  const title = String(body[config.titleField] ?? ENTITY_LABELS[entity] ?? "רשומה");
  await activity(db, weddingId, entity, entityId, "created", `${ENTITY_LABELS[entity] ?? "רשומה"} נוסף: ${title}`);
  return serializeRow((result.data ?? {}) as Record<string, unknown>);
}

async function importGuests(db: SupabaseAdmin, body: { guests?: Array<Record<string, unknown>> }) {
  const config = ENTITY_CONFIG.guests;
  const guests = body.guests;
  if (!Array.isArray(guests) || !guests.length) throw new Error("לא התקבלו רשומות לייבוא");
  if (guests.length > 5000) throw new Error("ניתן לייבא עד 5,000 רשומות בכל קובץ");
  const weddingId = await currentWeddingId(db);
  const timestamp = nowIso();
  const rows = guests.map((guest) => {
    validatePayload(config, guest);
    const row: Record<string, unknown> = { id: id(), wedding_id: weddingId, created_at: timestamp, updated_at: timestamp };
    Object.entries(config.fields).forEach(([key, column]) => { if (guest[key] !== undefined) row[column] = normalizeValue(config, key, guest[key]); });
    return row;
  });
  for (let index = 0; index < rows.length; index += 500) throwIfError(await db.from("guests").insert(rows.slice(index, index + 500)));
  await activity(db, weddingId, "guests", weddingId, "imported", `יובאו ${rows.length} רשומות אורחים מ-Excel`);
  return { imported: rows.length };
}

async function updateEntity(db: SupabaseAdmin, entity: string, entityId: string, body: Record<string, unknown>) {
  const config = ENTITY_CONFIG[entity];
  if (!config) throw new Error("סוג הרשומה אינו נתמך");
  const weddingId = await currentWeddingId(db);
  const updates: Record<string, unknown> = { updated_at: nowIso() };
  Object.entries(config.fields).forEach(([key, column]) => { if (body[key] !== undefined) updates[column] = normalizeValue(config, key, body[key]); });
  if (Object.keys(updates).length === 1) throw new Error("לא התקבלו שדות לעדכון");
  const result = await db.from(config.table).update(updates).eq("id", entityId).eq("wedding_id", weddingId).select().single();
  throwIfError(result);
  const title = String(body[config.titleField] ?? ENTITY_LABELS[entity] ?? "רשומה");
  await activity(db, weddingId, entity, entityId, "updated", `${ENTITY_LABELS[entity] ?? "רשומה"} עודכן: ${title}`);
  return serializeRow((result.data ?? {}) as Record<string, unknown>);
}

async function deleteEntity(db: SupabaseAdmin, entity: string, entityId: string) {
  const config = ENTITY_CONFIG[entity];
  if (!config) throw new Error("סוג הרשומה אינו נתמך");
  const weddingId = await currentWeddingId(db);
  const existing = await db.from(config.table).select("*").eq("id", entityId).eq("wedding_id", weddingId).maybeSingle();
  throwIfError(existing);
  if (!existing.data) throw new Error("הרשומה לא נמצאה");
  if (entity === "documents" && existing.data.storage_key) throwIfError(await db.storage.from(DOCUMENT_BUCKET).remove([String(existing.data.storage_key)]));
  throwIfError(await db.from(config.table).delete().eq("id", entityId).eq("wedding_id", weddingId));
  await activity(db, weddingId, entity, entityId, "deleted", `${ENTITY_LABELS[entity] ?? "רשומה"} נמחק`);
}

async function readRows(db: SupabaseAdmin, table: string, weddingId: string, orderColumn = "created_at", ascending = false) {
  const result = await db.from(table).select("*").eq("wedding_id", weddingId).order(orderColumn, { ascending, nullsFirst: false });
  throwIfError(result);
  return (result.data ?? []).map((row) => serializeRow(row as Record<string, unknown>));
}

async function bootstrap(db: SupabaseAdmin) {
  const weddingId = await currentWeddingId(db);
  await ensureVenueChecklists(db, weddingId);
  const [wedding, guests, venues, venueFees, venueChecklistItems, vendors, budgetItems, payments, tasks, eventDates, documents, notes, decisions, decisionOptions, activities] = await Promise.all([
    db.from("weddings").select("*").eq("id", weddingId).single(),
    readRows(db, "guests", weddingId), readRows(db, "venues", weddingId), readRows(db, "venue_fees", weddingId),
    readRows(db, "venue_checklist_items", weddingId, "section", true), readRows(db, "vendors", weddingId),
    readRows(db, "budget_items", weddingId), readRows(db, "payments", weddingId, "due_date", true),
    readRows(db, "tasks", weddingId, "due_date", true), readRows(db, "event_dates", weddingId, "start_date", true),
    readRows(db, "documents", weddingId, "uploaded_at"), readRows(db, "notes", weddingId, "updated_at"),
    readRows(db, "decisions", weddingId, "deadline", true),
    db.from("decision_options").select("*").in("decision_id", (await db.from("decisions").select("id").eq("wedding_id", weddingId)).data?.map((row) => row.id) ?? [""]),
    db.from("activity_log").select("*").eq("wedding_id", weddingId).order("created_at", { ascending: false }).limit(12),
  ]);
  throwIfError(wedding); throwIfError(decisionOptions); throwIfError(activities);
  const options = (decisionOptions.data ?? []).map((row) => serializeRow(row as Record<string, unknown>));
  return {
    wedding: serializeRow(wedding.data as Record<string, unknown>), guests, venues, venueFees, venueChecklistItems,
    vendors, budgetItems, payments, tasks, eventDates, documents, notes,
    decisions: decisions.map((decision) => ({ ...decision, options: options.filter((option) => option.decisionId === decision.id) })),
    activities: (activities.data ?? []).map((row) => serializeRow(row as Record<string, unknown>)),
  };
}

async function updateWedding(db: SupabaseAdmin, body: Record<string, unknown>) {
  const weddingId = await currentWeddingId(db);
  const allowed: Record<string, string> = { name: "name", dateStart: "date_start", dateEnd: "date_end", expectedGuests: "expected_guests", budgetAgorot: "budget_agorot", currency: "currency", language: "language" };
  const updates: Record<string, unknown> = { updated_at: nowIso() };
  Object.entries(allowed).forEach(([key, column]) => {
    if (body[key] === undefined) return;
    if (["expectedGuests", "budgetAgorot"].includes(key)) {
      const value = Number(body[key]);
      if (!Number.isFinite(value) || value < 0) throw new Error("יש להזין מספר חיובי");
      updates[column] = Math.round(value);
    } else if (["dateStart", "dateEnd"].includes(key)) updates[column] = body[key] || null;
    else updates[column] = String(body[key] ?? "").trim();
  });
  const result = await db.from("weddings").update(updates).eq("id", weddingId).select().single();
  throwIfError(result);
  await activity(db, weddingId, "settings", weddingId, "updated", "הגדרות החתונה עודכנו");
  return serializeRow(result.data as Record<string, unknown>);
}

const CSV_COLUMNS: Record<string, Array<[string, string]>> = {
  guests: [["first_name", "שם פרטי"], ["last_name", "שם משפחה"], ["family_name", "שיוך למשפחה"], ["group_name", "קבוצה"], ["side", "צד"], ["phone", "טלפון"], ["email", "אימייל"], ["number_invited", "מוזמנים"], ["number_confirmed", "מאושרים"], ["rsvp_status", "סטטוס RSVP"], ["special_meal", "מנה מיוחדת"], ["table_number", "שולחן"], ["notes", "הערות"]],
  venues: [["name", "אולם"], ["city", "עיר"], ["minimum_guests", "מינימום אורחים"], ["maximum_guests", "מקסימום אורחים"], ["price_per_guest_agorot", "מחיר מפורסם באגורות"], ["minimum_commitment", "התחייבות מינימום"], ["status", "סטטוס"], ["notes", "הערות"]],
  vendors: [["vendor_name", "ספק"], ["category", "קטגוריה"], ["contact_person", "איש קשר"], ["phone", "טלפון"], ["quoted_price_agorot", "הצעה באגורות"], ["agreed_price_agorot", "סכום מוסכם באגורות"], ["amount_paid_agorot", "שולם באגורות"], ["payment_due_date", "מועד תשלום"], ["status", "סטטוס"]],
  budgetItems: [["category", "קטגוריה"], ["description", "תיאור"], ["planned_amount_agorot", "מתוכנן באגורות"], ["actual_amount_agorot", "בפועל באגורות"], ["paid_amount_agorot", "שולם באגורות"], ["vendor_name", "ספק"], ["due_date", "תאריך יעד"], ["notes", "הערות"]],
  payments: [["vendor_name", "ספק"], ["description", "תיאור"], ["amount_agorot", "סכום באגורות"], ["payment_date", "תאריך תשלום"], ["due_date", "תאריך יעד"], ["payment_method", "אמצעי תשלום"], ["status", "סטטוס"], ["notes", "הערות"]],
};
const DATE_COLUMNS = new Set(["payment_due_date", "due_date", "payment_date", "date_start", "date_end", "start_date", "end_date", "deadline"]);

function csvCell(value: unknown) { return `"${String(value ?? "").replaceAll('"', '""')}"`; }

async function exportCsv(db: SupabaseAdmin, entity: string) {
  const config = ENTITY_CONFIG[entity];
  const columns = CSV_COLUMNS[entity];
  if (!config || !columns) return error("אין יצוא זמין למסך זה", 404);
  const weddingId = await currentWeddingId(db);
  const result = await db.from(config.table).select(columns.map(([column]) => column).join(",")).eq("wedding_id", weddingId);
  throwIfError(result);
  const records = (result.data ?? []) as unknown as Array<Record<string, unknown>>;
  const output = [columns.map(([, label]) => csvCell(label)).join(","), ...records.map((row) => columns.map(([column]) => csvCell(DATE_COLUMNS.has(column) ? isoToDisplayDate(String(row[column] ?? "")) : row[column])).join(","))].join("\r\n");
  return new Response(`\uFEFF${output}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="weddingos-${entity}.csv"`, "Cache-Control": "no-store" } });
}

async function uploadDocument(request: Request, db: SupabaseAdmin) {
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return error("יש לבחור קובץ להעלאה");
  if (file.size > 15 * 1024 * 1024) return error("גודל הקובץ המקסימלי הוא 15MB");
  const weddingId = await currentWeddingId(db);
  const documentId = id();
  const storageKey = `${weddingId}/${documentId}/${file.name.replace(/[^\p{L}\p{N}._-]/gu, "-")}`;
  throwIfError(await db.storage.from(DOCUMENT_BUCKET).upload(storageKey, await file.arrayBuffer(), { contentType: file.type || "application/octet-stream", upsert: false }));
  const timestamp = nowIso();
  const title = String(form.get("title") || file.name).trim();
  const row = { id: documentId, wedding_id: weddingId, storage_key: storageKey, file_name: file.name, title, type: String(form.get("type") || "Other"), mime_type: file.type || "application/octet-stream", size_bytes: file.size, linked_vendor_id: String(form.get("linkedVendorId") || "") || null, linked_venue_id: String(form.get("linkedVenueId") || "") || null, uploaded_at: timestamp, notes: String(form.get("notes") || "") };
  const result = await db.from("documents").insert(row).select().single();
  throwIfError(result);
  await activity(db, weddingId, "documents", documentId, "created", `מסמך הועלה: ${title}`);
  return json(serializeRow(result.data as Record<string, unknown>), 201);
}

async function downloadDocument(db: SupabaseAdmin, documentId: string) {
  const weddingId = await currentWeddingId(db);
  const document = await db.from("documents").select("*").eq("id", documentId).eq("wedding_id", weddingId).maybeSingle();
  throwIfError(document);
  if (!document.data?.storage_key) return error("המסמך לא נמצא", 404);
  const object = await db.storage.from(DOCUMENT_BUCKET).download(String(document.data.storage_key));
  throwIfError(object);
  if (!object.data) return error("הקובץ לא נמצא באחסון", 404);
  return new Response(object.data, { headers: { "Content-Type": String(document.data.mime_type || "application/octet-stream"), "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(String(document.data.file_name || "document"))}`, "Cache-Control": "private, max-age=60" } });
}

async function createDecisionOption(db: SupabaseAdmin, decisionId: string, label: string) {
  const weddingId = await currentWeddingId(db);
  const decision = await db.from("decisions").select("id").eq("id", decisionId).eq("wedding_id", weddingId).maybeSingle();
  throwIfError(decision);
  if (!decision.data || !label.trim()) throw new Error("לא ניתן להוסיף את האפשרות");
  const timestamp = nowIso();
  const result = await db.from("decision_options").insert({ id: id(), decision_id: decisionId, label: label.trim(), notes: "", selected: false, created_at: timestamp, updated_at: timestamp }).select().single();
  throwIfError(result);
  return serializeRow(result.data as Record<string, unknown>);
}

export async function handleWeddingApi(request: Request) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/")) return error("הנתיב לא נמצא", 404);
  try {
    const db = getSupabaseAdmin();
    await seedIfNeeded(db);
    if (request.method === "GET" && url.pathname === "/api/bootstrap") return json(await bootstrap(db));
    if (request.method === "PATCH" && url.pathname === "/api/wedding") return json(await updateWedding(db, await request.json() as Record<string, unknown>));
    if (request.method === "POST" && url.pathname === "/api/documents/upload") return uploadDocument(request, db);
    if (request.method === "POST" && url.pathname === "/api/guests/import") return json(await importGuests(db, await request.json() as { guests?: Array<Record<string, unknown>> }), 201);
    const fileMatch = url.pathname.match(/^\/api\/documents\/([^/]+)\/file$/);
    if (request.method === "GET" && fileMatch) return downloadDocument(db, fileMatch[1]);
    const exportMatch = url.pathname.match(/^\/api\/export\/([^/]+)$/);
    if (request.method === "GET" && exportMatch) return exportCsv(db, exportMatch[1]);
    const optionMatch = url.pathname.match(/^\/api\/decisions\/([^/]+)\/options$/);
    if (request.method === "POST" && optionMatch) {
      const body = await request.json() as { label?: string };
      return json(await createDecisionOption(db, optionMatch[1], body.label ?? ""), 201);
    }
    const entityMatch = url.pathname.match(/^\/api\/([^/]+)(?:\/([^/]+))?$/);
    if (!entityMatch) return error("הנתיב לא נמצא", 404);
    const [, entity, entityId] = entityMatch;
    if (request.method === "POST" && !entityId) return json(await createEntity(db, entity, await request.json() as Record<string, unknown>), 201);
    if (request.method === "PATCH" && entityId) return json(await updateEntity(db, entity, entityId, await request.json() as Record<string, unknown>));
    if (request.method === "DELETE" && entityId) { await deleteEntity(db, entity, entityId); return json({ ok: true }); }
    return error("הפעולה אינה נתמכת", 405);
  } catch (cause) {
    console.error("WeddingOS API error", cause);
    return error(cause instanceof Error ? cause.message : "אירעה שגיאה לא צפויה", 500);
  }
}
