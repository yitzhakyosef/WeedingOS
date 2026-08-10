"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { AppShell } from "../components/app-shell";
import { Dashboard } from "../components/dashboard";
import { GuestsModule } from "../components/guests-module";
import { VenuesModule } from "../components/venue-module";
import { BudgetModule, VendorsModule } from "../components/vendor-budget-modules";
import { PaymentsModule, TasksModule } from "../components/payment-task-modules";
import {
  CalendarModule, DecisionsModule, DocumentsModule, NotesModule,
} from "../components/planning-modules";
import { SettingsModule } from "../components/settings-module";
import type { CrudActions } from "../components/module-types";
import { ErrorScreen, LoadingScreen } from "../components/ui";
import { EMPTY_APP_DATA, type AppData, type ModuleKey } from "../lib/domain";
import { guestAttendanceEstimate } from "../lib/calculations";

async function requestJson(url: string, init?: RequestInit) {
  const response = await fetch(url, init);
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error || "הפעולה לא הושלמה. נסו שוב.");
  }
  return response.json();
}

export default function WeddingOSPage() {
  const [data, setData] = useState<AppData>(EMPTY_APP_DATA);
  const [active, setActive] = useState<ModuleKey>("dashboard");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const payload = await requestJson("/api/bootstrap") as AppData;
      setData(payload);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "לא הצלחנו לטעון את WeddingOS");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    requestJson("/api/bootstrap")
      .then((payload) => {
        if (mounted) setData(payload as AppData);
      })
      .catch((cause) => {
        if (mounted) setError(cause instanceof Error ? cause.message : "לא הצלחנו לטעון את WeddingOS");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const mutate = useCallback(async (url: string, init: RequestInit, success: string) => {
    setSaving(true);
    try {
      await requestJson(url, init);
      await load(true);
      setToast(success);
    } catch (cause) {
      setToast(cause instanceof Error ? cause.message : "הפעולה לא הושלמה");
      throw cause;
    } finally {
      setSaving(false);
    }
  }, [load]);

  const actions = useMemo<CrudActions>(() => ({
    saving,
    create: (entity, payload) => mutate(`/api/${entity}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }, "נוסף בהצלחה"),
    importGuests: (guests) => mutate("/api/guests/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ guests }) }, `${guests.length} רשומות יובאו בהצלחה`),
    update: (entity, id, payload) => mutate(`/api/${entity}/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }, "השינויים נשמרו"),
    remove: (entity, id) => mutate(`/api/${entity}/${id}`, { method: "DELETE" }, "נמחק בהצלחה"),
    uploadDocument: (payload) => mutate("/api/documents/upload", { method: "POST", body: payload }, "המסמך הועלה"),
    createDecisionOption: (decisionId, label) => mutate(`/api/decisions/${decisionId}/options`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label }) }, "האפשרות נוספה"),
    updateWedding: (payload) => mutate("/api/wedding", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }, "הגדרות החתונה נשמרו"),
  }), [mutate, saving]);

  if (loading) return <LoadingScreen />;
  if (error) return <ErrorScreen message={error} onRetry={() => void load()} />;

  const estimatedGuests = guestAttendanceEstimate(data.guests) || data.wedding.expectedGuests;

  return (
    <AppShell wedding={data.wedding} active={active} onNavigate={setActive} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen}>
      {active === "dashboard" ? <Dashboard data={data} onNavigate={setActive} /> : null}
      {active === "guests" ? <GuestsModule guests={data.guests} actions={actions} /> : null}
      {active === "venues" ? <VenuesModule venues={data.venues} fees={data.venueFees} checklistItems={data.venueChecklistItems} estimatedGuests={estimatedGuests} actions={actions} /> : null}
      {active === "vendors" ? <VendorsModule vendors={data.vendors} documents={data.documents} actions={actions} /> : null}
      {active === "budgetItems" ? <BudgetModule items={data.budgetItems} vendors={data.vendors} totalBudget={data.wedding.budgetAgorot} actions={actions} /> : null}
      {active === "payments" ? <PaymentsModule payments={data.payments} vendors={data.vendors} actions={actions} /> : null}
      {active === "tasks" ? <TasksModule tasks={data.tasks} vendors={data.vendors} venues={data.venues} actions={actions} /> : null}
      {active === "eventDates" ? <CalendarModule events={data.eventDates} vendors={data.vendors} venues={data.venues} actions={actions} /> : null}
      {active === "documents" ? <DocumentsModule documents={data.documents} vendors={data.vendors} venues={data.venues} actions={actions} /> : null}
      {active === "notes" ? <NotesModule notes={data.notes} actions={actions} /> : null}
      {active === "decisions" ? <DecisionsModule decisions={data.decisions} actions={actions} /> : null}
      {active === "settings" ? <SettingsModule wedding={data.wedding} actions={actions} /> : null}
      {toast ? <div className="toast"><CheckCircle2 size={18} /><span>{toast}</span><button onClick={() => setToast("")} aria-label="סגירה"><X size={16} /></button></div> : null}
    </AppShell>
  );
}
