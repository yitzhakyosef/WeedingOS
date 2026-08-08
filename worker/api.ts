import type {
  D1Database,
  D1PreparedStatement,
  R2Bucket,
} from "@cloudflare/workers-types";
import { SCHEMA_STATEMENTS } from "../db/schema";
import {
  DEMO_VENUES,
  DEMO_WEDDING_ID,
  VENUE_CHECKLIST_TEMPLATE,
} from "../lib/seed";

export type WeddingApiEnv = {
  DB: D1Database;
  WEDDING_FILES: R2Bucket;
};

type EntityConfig = {
  table: string;
  fields: Record<string, string>;
  required: string[];
  titleField: string;
  booleanFields?: string[];
  numericFields?: string[];
};

const nowIso = () => new Date().toISOString();
const id = () => crypto.randomUUID();

const ENTITY_CONFIG: Record<string, EntityConfig> = {
  guests: {
    table: "guests",
    titleField: "firstName",
    required: ["firstName"],
    booleanFields: ["transportNeeded"],
    numericFields: ["numberInvited", "numberConfirmed", "adults", "children"],
    fields: {
      groupName: "group_name", firstName: "first_name", lastName: "last_name",
      side: "side", relationship: "relationship", phone: "phone", email: "email",
      numberInvited: "number_invited", numberConfirmed: "number_confirmed",
      rsvpStatus: "rsvp_status", adults: "adults", children: "children",
      specialMeal: "special_meal", accessibilityNeeds: "accessibility_needs",
      transportNeeded: "transport_needed", notes: "notes", tableNumber: "table_number",
    },
  },
  venues: {
    table: "venues",
    titleField: "name",
    required: ["name"],
    booleanFields: ["vatIncluded", "isFavorite"],
    numericFields: [
      "minimumGuests", "maximumGuests", "pricePerGuestAgorot", "minimumCommitment",
      "supplierMealPriceAgorot", "childMealPriceAgorot", "ratingPrice", "ratingFood",
      "ratingService", "ratingLocation", "ratingParking", "ratingAppearance",
      "ratingAccessibility", "ratingWinter", "ratingContract", "ratingValue",
    ],
    fields: {
      name: "name", city: "city", address: "address", contactPerson: "contact_person",
      phone: "phone", email: "email", website: "website", minimumGuests: "minimum_guests",
      maximumGuests: "maximum_guests", pricePerGuestAgorot: "price_per_guest_agorot",
      minimumCommitment: "minimum_commitment", supplierMealPriceAgorot: "supplier_meal_price_agorot",
      childMealPriceAgorot: "child_meal_price_agorot", vatIncluded: "vat_included",
      ratingPrice: "rating_price", ratingFood: "rating_food", ratingService: "rating_service",
      ratingLocation: "rating_location", ratingParking: "rating_parking",
      ratingAppearance: "rating_appearance", ratingAccessibility: "rating_accessibility",
      ratingWinter: "rating_winter", ratingContract: "rating_contract", ratingValue: "rating_value",
      isFavorite: "is_favorite", status: "status", notes: "notes",
    },
  },
  venueFees: {
    table: "venue_fees",
    titleField: "name",
    required: ["venueId", "name"],
    booleanFields: ["mandatory"],
    numericFields: ["amountAgorot"],
    fields: { venueId: "venue_id", name: "name", amountAgorot: "amount_agorot", mandatory: "mandatory", notes: "notes" },
  },
  venueChecklistItems: {
    table: "venue_checklist_items",
    titleField: "label",
    required: ["venueId", "section", "label"],
    booleanFields: ["completed"],
    fields: { venueId: "venue_id", section: "section", label: "label", answer: "answer", completed: "completed" },
  },
  vendors: {
    table: "vendors",
    titleField: "vendorName",
    required: ["vendorName", "category"],
    numericFields: ["quotedPriceAgorot", "agreedPriceAgorot", "depositAgorot", "amountPaidAgorot", "rating"],
    fields: {
      vendorName: "vendor_name", category: "category", contactPerson: "contact_person",
      phone: "phone", email: "email", website: "website", quotedPriceAgorot: "quoted_price_agorot",
      agreedPriceAgorot: "agreed_price_agorot", depositAgorot: "deposit_agorot",
      amountPaidAgorot: "amount_paid_agorot", paymentDueDate: "payment_due_date",
      status: "status", rating: "rating", notes: "notes",
    },
  },
  budgetItems: {
    table: "budget_items",
    titleField: "description",
    required: ["category", "description"],
    numericFields: ["plannedAmountAgorot", "actualAmountAgorot", "paidAmountAgorot"],
    fields: {
      category: "category", description: "description", plannedAmountAgorot: "planned_amount_agorot",
      actualAmountAgorot: "actual_amount_agorot", paidAmountAgorot: "paid_amount_agorot",
      vendorId: "vendor_id", vendorName: "vendor_name", dueDate: "due_date", notes: "notes",
    },
  },
  payments: {
    table: "payments",
    titleField: "description",
    required: ["description", "amountAgorot"],
    numericFields: ["amountAgorot"],
    fields: {
      vendorId: "vendor_id", vendorName: "vendor_name", description: "description",
      amountAgorot: "amount_agorot", paymentDate: "payment_date", dueDate: "due_date",
      paymentMethod: "payment_method", status: "status", receiptDocumentId: "receipt_document_id", notes: "notes",
    },
  },
  tasks: {
    table: "tasks",
    titleField: "title",
    required: ["title"],
    fields: {
      title: "title", category: "category", description: "description", assignedTo: "assigned_to",
      priority: "priority", dueDate: "due_date", status: "status", linkedVendorId: "linked_vendor_id",
      linkedVenueId: "linked_venue_id", notes: "notes",
    },
  },
  eventDates: {
    table: "event_dates",
    titleField: "title",
    required: ["title", "startDate"],
    fields: {
      title: "title", type: "type", startDate: "start_date", endDate: "end_date",
      startTime: "start_time", location: "location", linkedVendorId: "linked_vendor_id",
      linkedVenueId: "linked_venue_id", notes: "notes",
    },
  },
  notes: {
    table: "notes",
    titleField: "title",
    required: ["title"],
    booleanFields: ["pinned"],
    fields: { title: "title", category: "category", body: "body", pinned: "pinned" },
  },
  decisions: {
    table: "decisions",
    titleField: "title",
    required: ["title"],
    fields: { title: "title", deadline: "deadline", status: "status", notes: "notes", finalOptionId: "final_option_id" },
  },
  documents: {
    table: "documents",
    titleField: "title",
    required: ["title"],
    fields: {
      title: "title", type: "type", linkedVendorId: "linked_vendor_id",
      linkedVenueId: "linked_venue_id", notes: "notes",
    },
  },
};

const BOOLEAN_COLUMNS = new Set([
  "transport_needed", "vat_included", "is_favorite", "mandatory", "completed", "pinned", "selected",
]);

const ENTITY_LABELS: Record<string, string> = {
  guests: "אורח", venues: "אולם", venueFees: "עלות אולם", vendors: "ספק",
  budgetItems: "סעיף תקציב", payments: "תשלום", tasks: "משימה",
  eventDates: "תאריך", notes: "פתק", decisions: "החלטה", documents: "מסמך",
};

function camelCase(value: string) {
  return value.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

function serializeRow(row: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      camelCase(key),
      BOOLEAN_COLUMNS.has(key) ? Boolean(value) : value,
    ]),
  );
}

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function error(message: string, status = 400) {
  return json({ error: message }, status);
}

async function runChunks(db: D1Database, statements: D1PreparedStatement[]) {
  for (let index = 0; index < statements.length; index += 50) {
    await db.batch(statements.slice(index, index + 50));
  }
}

async function ensureSchema(db: D1Database) {
  await runChunks(db, SCHEMA_STATEMENTS.map((statement) => db.prepare(statement)));
}

async function seedIfNeeded(db: D1Database) {
  const wedding = await db.prepare("SELECT id FROM weddings LIMIT 1").first();
  if (wedding) return;
  const timestamp = nowIso();
  const statements: D1PreparedStatement[] = [
    db.prepare(`INSERT INTO weddings (id, name, date_start, date_end, expected_guests, budget_agorot, currency, language, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
      DEMO_WEDDING_ID, "החתונה שלנו", "2027-03-07", "2027-03-11", 300, 0, "ILS", "he", timestamp, timestamp,
    ),
    ...DEMO_VENUES.map((venue) => db.prepare(`INSERT INTO venues
      (id, wedding_id, name, city, is_favorite, status, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 'Evaluating', ?, ?, ?)`).bind(
      venue.id, DEMO_WEDDING_ID, venue.name, venue.city, venue.favorite,
      "מחירים ופרטי הצעה טרם הוזנו — נתון התחלתי בלבד.", timestamp, timestamp,
    )),
    db.prepare(`INSERT INTO guests
      (id, wedding_id, group_name, first_name, last_name, side, relationship, number_invited, number_confirmed, rsvp_status, adults, children, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
      "guest-demo-cohen", DEMO_WEDDING_ID, "משפחת כהן", "משפחת", "כהן", "Mutual", "חברים", 5, 0, "Not contacted", 4, 1, timestamp, timestamp,
    ),
    db.prepare(`INSERT INTO tasks (id, wedding_id, title, category, description, assigned_to, priority, due_date, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
      "task-demo-venue", DEMO_WEDDING_ID, "לתאם ביקורים באולמות", "Venue", "לתאם מועדים עם ארבעת האולמות שברשימה.", "שנינו", "High", "2026-08-16", "In Progress", timestamp, timestamp,
    ),
    db.prepare(`INSERT INTO tasks (id, wedding_id, title, category, description, assigned_to, priority, due_date, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
      "task-demo-budget", DEMO_WEDDING_ID, "להגדיר מסגרת תקציב", "Budget", "לקבוע סכום יעד לפני קבלת החלטות מחייבות.", "שנינו", "Critical", "2026-08-12", "To Do", timestamp, timestamp,
    ),
    db.prepare(`INSERT INTO decisions (id, wedding_id, title, deadline, status, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).bind(
      "decision-demo-venue", DEMO_WEDDING_ID, "בחירת אולם", "2026-09-15", "Open", "להשוות מחיר אפקטיבי, התאמה לחורף וגמישות חוזית.", timestamp, timestamp,
    ),
    ...DEMO_VENUES.map((venue) => db.prepare(`INSERT INTO decision_options
      (id, decision_id, label, notes, selected, created_at, updated_at) VALUES (?, ?, ?, '', 0, ?, ?)`).bind(
      `option-${venue.id}`, "decision-demo-venue", `${venue.name}${venue.city ? ` — ${venue.city}` : ""}`, timestamp, timestamp,
    )),
    db.prepare(`INSERT INTO notes (id, wedding_id, title, category, body, pinned, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).bind(
      "note-demo-focus", DEMO_WEDDING_ID, "הפוקוס השבועי", "General", "לסגור ביקורים באולמות ולהתחיל לבנות מסגרת תקציב ראשונית.", 1, timestamp, timestamp,
    ),
    db.prepare(`INSERT INTO event_dates (id, wedding_id, title, type, start_date, end_date, start_time, location, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
      "date-demo-window", DEMO_WEDDING_ID, "חלון תאריכי החתונה", "Wedding", "2027-03-07", "2027-03-11", "", "", "התאריך הסופי טרם נבחר.", timestamp, timestamp,
    ),
    db.prepare(`INSERT INTO activity_log (id, wedding_id, entity_type, entity_id, action, summary, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(
      id(), DEMO_WEDDING_ID, "wedding", DEMO_WEDDING_ID, "created", "מרחב WeddingOS הוכן לתכנון", timestamp,
    ),
  ];
  await runChunks(db, statements);
}

async function ensureVenueChecklists(db: D1Database, weddingId: string) {
  const venues = await db.prepare("SELECT id FROM venues WHERE wedding_id = ?").bind(weddingId).all<{ id: string }>();
  const statements: D1PreparedStatement[] = [];
  const timestamp = nowIso();
  for (const venue of venues.results) {
    const count = await db.prepare("SELECT COUNT(*) AS count FROM venue_checklist_items WHERE venue_id = ?").bind(venue.id).first<{ count: number }>();
    if (Number(count?.count) > 0) continue;
    for (const [section, label] of VENUE_CHECKLIST_TEMPLATE) {
      statements.push(db.prepare(`INSERT INTO venue_checklist_items
        (id, wedding_id, venue_id, section, label, answer, completed, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, '', 0, ?, ?)`).bind(id(), weddingId, venue.id, section, label, timestamp, timestamp));
    }
  }
  await runChunks(db, statements);
}

async function currentWeddingId(db: D1Database) {
  const row = await db.prepare("SELECT id FROM weddings ORDER BY created_at LIMIT 1").first<{ id: string }>();
  if (!row) throw new Error("לא נמצא אירוע פעיל");
  return row.id;
}

async function activity(db: D1Database, weddingId: string, entity: string, entityId: string, action: string, summary: string) {
  await db.prepare(`INSERT INTO activity_log (id, wedding_id, entity_type, entity_id, action, summary, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(id(), weddingId, entity, entityId, action, summary, nowIso()).run();
}

function normalizeValue(config: EntityConfig, key: string, value: unknown) {
  if (config.booleanFields?.includes(key)) return value ? 1 : 0;
  if (config.numericFields?.includes(key)) {
    const parsed = Number(value ?? 0);
    if (!Number.isFinite(parsed) || parsed < 0) throw new Error("יש להזין מספר חיובי");
    return Math.round(parsed);
  }
  return typeof value === "string" ? value.trim() : value ?? "";
}

function validatePayload(config: EntityConfig, body: Record<string, unknown>) {
  for (const field of config.required) {
    const value = body[field];
    if (value === undefined || value === null || value === "") {
      throw new Error("נא למלא את כל שדות החובה");
    }
  }
}

async function createEntity(db: D1Database, entity: string, body: Record<string, unknown>) {
  const config = ENTITY_CONFIG[entity];
  if (!config) throw new Error("סוג הרשומה אינו נתמך");
  validatePayload(config, body);
  const weddingId = await currentWeddingId(db);
  const entityId = id();
  const timestamp = nowIso();
  const entries = Object.entries(config.fields).filter(([key]) => body[key] !== undefined);
  const columns = entries.map(([, column]) => column);
  const values = entries.map(([key]) => normalizeValue(config, key, body[key]));
  const placeholders = Array(columns.length + 4).fill("?").join(", ");
  await db.prepare(`INSERT INTO ${config.table} (id, wedding_id, ${columns.join(", ")}, created_at, updated_at) VALUES (${placeholders})`)
    .bind(entityId, weddingId, ...values, timestamp, timestamp).run();
  if (entity === "venues") await ensureVenueChecklists(db, weddingId);
  const title = String(body[config.titleField] ?? ENTITY_LABELS[entity] ?? "רשומה");
  await activity(db, weddingId, entity, entityId, "created", `${ENTITY_LABELS[entity] ?? "רשומה"} נוסף: ${title}`);
  const row = await db.prepare(`SELECT * FROM ${config.table} WHERE id = ? AND wedding_id = ?`).bind(entityId, weddingId).first<Record<string, unknown>>();
  return serializeRow(row ?? {});
}

async function updateEntity(db: D1Database, entity: string, entityId: string, body: Record<string, unknown>) {
  const config = ENTITY_CONFIG[entity];
  if (!config) throw new Error("סוג הרשומה אינו נתמך");
  const weddingId = await currentWeddingId(db);
  const entries = Object.entries(config.fields).filter(([key]) => body[key] !== undefined);
  if (!entries.length) throw new Error("לא התקבלו שדות לעדכון");
  const assignments = entries.map(([, column]) => `${column} = ?`);
  const values = entries.map(([key]) => normalizeValue(config, key, body[key]));
  await db.prepare(`UPDATE ${config.table} SET ${assignments.join(", ")}, updated_at = ? WHERE id = ? AND wedding_id = ?`)
    .bind(...values, nowIso(), entityId, weddingId).run();
  const title = String(body[config.titleField] ?? ENTITY_LABELS[entity] ?? "רשומה");
  await activity(db, weddingId, entity, entityId, "updated", `${ENTITY_LABELS[entity] ?? "רשומה"} עודכן: ${title}`);
  const row = await db.prepare(`SELECT * FROM ${config.table} WHERE id = ? AND wedding_id = ?`).bind(entityId, weddingId).first<Record<string, unknown>>();
  return serializeRow(row ?? {});
}

async function deleteEntity(env: WeddingApiEnv, entity: string, entityId: string) {
  const config = ENTITY_CONFIG[entity];
  if (!config) throw new Error("סוג הרשומה אינו נתמך");
  const weddingId = await currentWeddingId(env.DB);
  const existing = await env.DB.prepare(`SELECT * FROM ${config.table} WHERE id = ? AND wedding_id = ?`).bind(entityId, weddingId).first<Record<string, unknown>>();
  if (!existing) throw new Error("הרשומה לא נמצאה");
  if (entity === "documents" && existing.storage_key && env.WEDDING_FILES) {
    await env.WEDDING_FILES.delete(String(existing.storage_key));
  }
  await env.DB.prepare(`DELETE FROM ${config.table} WHERE id = ? AND wedding_id = ?`).bind(entityId, weddingId).run();
  await activity(env.DB, weddingId, entity, entityId, "deleted", `${ENTITY_LABELS[entity] ?? "רשומה"} נמחק`);
}

async function readRows(db: D1Database, table: string, weddingId: string, order = "created_at DESC") {
  const result = await db.prepare(`SELECT * FROM ${table} WHERE wedding_id = ? ORDER BY ${order}`).bind(weddingId).all<Record<string, unknown>>();
  return result.results.map(serializeRow);
}

async function bootstrap(db: D1Database) {
  const weddingId = await currentWeddingId(db);
  await ensureVenueChecklists(db, weddingId);
  const [wedding, guests, venues, venueFees, venueChecklistItems, vendors, budgetItems, payments, tasks, eventDates, documents, notes, decisions, decisionOptions, activities] = await Promise.all([
    db.prepare("SELECT * FROM weddings WHERE id = ?").bind(weddingId).first<Record<string, unknown>>(),
    readRows(db, "guests", weddingId), readRows(db, "venues", weddingId),
    readRows(db, "venue_fees", weddingId), readRows(db, "venue_checklist_items", weddingId, "section, label"),
    readRows(db, "vendors", weddingId), readRows(db, "budget_items", weddingId),
    readRows(db, "payments", weddingId, "due_date"), readRows(db, "tasks", weddingId, "due_date"),
    readRows(db, "event_dates", weddingId, "start_date"), readRows(db, "documents", weddingId, "uploaded_at DESC"),
    readRows(db, "notes", weddingId, "pinned DESC, updated_at DESC"), readRows(db, "decisions", weddingId, "deadline"),
    db.prepare("SELECT * FROM decision_options WHERE decision_id IN (SELECT id FROM decisions WHERE wedding_id = ?) ORDER BY created_at").bind(weddingId).all<Record<string, unknown>>(),
    db.prepare("SELECT * FROM activity_log WHERE wedding_id = ? ORDER BY created_at DESC LIMIT 12").bind(weddingId).all<Record<string, unknown>>(),
  ]);
  const serializedOptions = decisionOptions.results.map(serializeRow);
  return {
    wedding: serializeRow(wedding ?? {}), guests, venues, venueFees, venueChecklistItems,
    vendors, budgetItems, payments, tasks, eventDates, documents, notes,
    decisions: decisions.map((decision) => ({
      ...decision,
      options: serializedOptions.filter((option) => option.decisionId === decision.id),
    })),
    activities: activities.results.map(serializeRow),
  };
}

async function updateWedding(db: D1Database, body: Record<string, unknown>) {
  const weddingId = await currentWeddingId(db);
  const allowed: Record<string, string> = {
    name: "name", dateStart: "date_start", dateEnd: "date_end", expectedGuests: "expected_guests",
    budgetAgorot: "budget_agorot", currency: "currency", language: "language",
  };
  const entries = Object.entries(allowed).filter(([key]) => body[key] !== undefined);
  if (!entries.length) throw new Error("לא התקבלו שדות לעדכון");
  const values = entries.map(([key]) => {
    if (["expectedGuests", "budgetAgorot"].includes(key)) {
      const number = Number(body[key]);
      if (!Number.isFinite(number) || number < 0) throw new Error("יש להזין מספר חיובי");
      return Math.round(number);
    }
    return String(body[key] ?? "").trim();
  });
  await db.prepare(`UPDATE weddings SET ${entries.map(([, column]) => `${column} = ?`).join(", ")}, updated_at = ? WHERE id = ?`)
    .bind(...values, nowIso(), weddingId).run();
  await activity(db, weddingId, "settings", weddingId, "updated", "הגדרות החתונה עודכנו");
  const row = await db.prepare("SELECT * FROM weddings WHERE id = ?").bind(weddingId).first<Record<string, unknown>>();
  return serializeRow(row ?? {});
}

const CSV_COLUMNS: Record<string, Array<[string, string]>> = {
  guests: [["first_name", "שם פרטי"], ["last_name", "שם משפחה"], ["group_name", "משפחה/קבוצה"], ["side", "צד"], ["phone", "טלפון"], ["email", "אימייל"], ["number_invited", "מוזמנים"], ["number_confirmed", "מאושרים"], ["rsvp_status", "סטטוס RSVP"], ["special_meal", "מנה מיוחדת"], ["table_number", "שולחן"], ["notes", "הערות"]],
  venues: [["name", "אולם"], ["city", "עיר"], ["minimum_guests", "מינימום אורחים"], ["maximum_guests", "מקסימום אורחים"], ["price_per_guest_agorot", "מחיר מפורסם באגורות"], ["minimum_commitment", "התחייבות מינימום"], ["status", "סטטוס"], ["notes", "הערות"]],
  vendors: [["vendor_name", "ספק"], ["category", "קטגוריה"], ["contact_person", "איש קשר"], ["phone", "טלפון"], ["quoted_price_agorot", "הצעה באגורות"], ["agreed_price_agorot", "סכום מוסכם באגורות"], ["amount_paid_agorot", "שולם באגורות"], ["status", "סטטוס"]],
  budgetItems: [["category", "קטגוריה"], ["description", "תיאור"], ["planned_amount_agorot", "מתוכנן באגורות"], ["actual_amount_agorot", "בפועל באגורות"], ["paid_amount_agorot", "שולם באגורות"], ["vendor_name", "ספק"], ["due_date", "תאריך יעד"], ["notes", "הערות"]],
  payments: [["vendor_name", "ספק"], ["description", "תיאור"], ["amount_agorot", "סכום באגורות"], ["payment_date", "תאריך תשלום"], ["due_date", "תאריך יעד"], ["payment_method", "אמצעי תשלום"], ["status", "סטטוס"], ["notes", "הערות"]],
};

function csvCell(value: unknown) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

async function exportCsv(db: D1Database, entity: string) {
  const config = ENTITY_CONFIG[entity];
  const columns = CSV_COLUMNS[entity];
  if (!config || !columns) return error("אין יצוא זמין למסך זה", 404);
  const weddingId = await currentWeddingId(db);
  const rows = await db.prepare(`SELECT ${columns.map(([column]) => column).join(", ")} FROM ${config.table} WHERE wedding_id = ?`).bind(weddingId).all<Record<string, unknown>>();
  const output = [columns.map(([, label]) => csvCell(label)).join(","), ...rows.results.map((row) => columns.map(([column]) => csvCell(row[column])).join(","))].join("\r\n");
  return new Response(`\uFEFF${output}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="weddingos-${entity}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

async function uploadDocument(request: Request, env: WeddingApiEnv) {
  if (!env.WEDDING_FILES) return error("אחסון המסמכים אינו זמין כרגע", 503);
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return error("יש לבחור קובץ להעלאה");
  if (file.size > 15 * 1024 * 1024) return error("גודל הקובץ המקסימלי הוא 15MB");
  const weddingId = await currentWeddingId(env.DB);
  const documentId = id();
  const storageKey = `${weddingId}/${documentId}/${file.name.replace(/[^\p{L}\p{N}._-]/gu, "-")}`;
  await env.WEDDING_FILES.put(storageKey, await file.arrayBuffer(), { httpMetadata: { contentType: file.type || "application/octet-stream" } });
  const timestamp = nowIso();
  const title = String(form.get("title") || file.name).trim();
  await env.DB.prepare(`INSERT INTO documents
    (id, wedding_id, storage_key, file_name, title, type, mime_type, size_bytes, linked_vendor_id, linked_venue_id, uploaded_at, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
    documentId, weddingId, storageKey, file.name, title, String(form.get("type") || "Other"),
    file.type || "application/octet-stream", file.size, String(form.get("linkedVendorId") || "") || null,
    String(form.get("linkedVenueId") || "") || null, timestamp, String(form.get("notes") || ""),
  ).run();
  await activity(env.DB, weddingId, "documents", documentId, "created", `מסמך הועלה: ${title}`);
  const row = await env.DB.prepare("SELECT * FROM documents WHERE id = ?").bind(documentId).first<Record<string, unknown>>();
  return json(serializeRow(row ?? {}), 201);
}

async function downloadDocument(env: WeddingApiEnv, documentId: string) {
  const weddingId = await currentWeddingId(env.DB);
  const document = await env.DB.prepare("SELECT * FROM documents WHERE id = ? AND wedding_id = ?").bind(documentId, weddingId).first<Record<string, unknown>>();
  if (!document?.storage_key) return error("המסמך לא נמצא", 404);
  const object = await env.WEDDING_FILES.get(String(document.storage_key));
  if (!object) return error("הקובץ לא נמצא באחסון", 404);
  return new Response(object.body as ReadableStream, {
    headers: {
      "Content-Type": String(document.mime_type || "application/octet-stream"),
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(String(document.file_name || "document"))}`,
      "Cache-Control": "private, max-age=60",
    },
  });
}

async function createDecisionOption(db: D1Database, decisionId: string, label: string) {
  const weddingId = await currentWeddingId(db);
  const decision = await db.prepare("SELECT id FROM decisions WHERE id = ? AND wedding_id = ?").bind(decisionId, weddingId).first();
  if (!decision || !label.trim()) throw new Error("לא ניתן להוסיף את האפשרות");
  const optionId = id();
  const timestamp = nowIso();
  await db.prepare(`INSERT INTO decision_options (id, decision_id, label, notes, selected, created_at, updated_at)
    VALUES (?, ?, ?, '', 0, ?, ?)`).bind(optionId, decisionId, label.trim(), timestamp, timestamp).run();
  const row = await db.prepare("SELECT * FROM decision_options WHERE id = ?").bind(optionId).first<Record<string, unknown>>();
  return serializeRow(row ?? {});
}

export async function handleWeddingApi(request: Request, env: WeddingApiEnv) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/")) return null;
  if (!env.DB) return error("מסד הנתונים אינו מחובר", 503);
  try {
    await ensureSchema(env.DB);
    await seedIfNeeded(env.DB);
    if (request.method === "GET" && url.pathname === "/api/bootstrap") return json(await bootstrap(env.DB));
    if (request.method === "PATCH" && url.pathname === "/api/wedding") return json(await updateWedding(env.DB, await request.json() as Record<string, unknown>));
    if (request.method === "POST" && url.pathname === "/api/documents/upload") return uploadDocument(request, env);
    const fileMatch = url.pathname.match(/^\/api\/documents\/([^/]+)\/file$/);
    if (request.method === "GET" && fileMatch) return downloadDocument(env, fileMatch[1]);
    const exportMatch = url.pathname.match(/^\/api\/export\/([^/]+)$/);
    if (request.method === "GET" && exportMatch) return exportCsv(env.DB, exportMatch[1]);
    const optionMatch = url.pathname.match(/^\/api\/decisions\/([^/]+)\/options$/);
    if (request.method === "POST" && optionMatch) {
      const body = await request.json() as { label?: string };
      return json(await createDecisionOption(env.DB, optionMatch[1], body.label ?? ""), 201);
    }
    const entityMatch = url.pathname.match(/^\/api\/([^/]+)(?:\/([^/]+))?$/);
    if (!entityMatch) return error("הנתיב לא נמצא", 404);
    const [, entity, entityId] = entityMatch;
    if (request.method === "POST" && !entityId) return json(await createEntity(env.DB, entity, await request.json() as Record<string, unknown>), 201);
    if (request.method === "PATCH" && entityId) return json(await updateEntity(env.DB, entity, entityId, await request.json() as Record<string, unknown>));
    if (request.method === "DELETE" && entityId) {
      await deleteEntity(env, entity, entityId);
      return json({ ok: true });
    }
    return error("הפעולה אינה נתמכת", 405);
  } catch (cause) {
    console.error("WeddingOS API error", cause);
    return error(cause instanceof Error ? cause.message : "אירעה שגיאה לא צפויה", 500);
  }
}
