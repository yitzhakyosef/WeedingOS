"use client";

import {
  ArrowLeft,
  Banknote,
  Building2,
  CalendarDays,
  CheckCircle2,
  CheckSquare2,
  CircleDollarSign,
  Clock3,
  FileUp,
  Plus,
  Sparkles,
  Store,
  UserPlus,
  UsersRound,
  WalletCards,
} from "lucide-react";
import type { AppData, ModuleKey } from "../lib/domain";
import {
  dateLabel,
  dateRangeLabel,
  daysUntilWedding,
  effectiveVenuePrice,
  formatMoney,
  guestAttendanceEstimate,
  paymentsDueSoon,
  venueOverallScore,
  venueTotalCost,
} from "../lib/calculations";
import { Button, Money, PageHeader, Progress, StatCard, StatusBadge } from "./ui";

export function Dashboard({ data, onNavigate }: { data: AppData; onNavigate: (module: ModuleKey) => void }) {
  const { wedding, guests, venues, venueFees, vendors, budgetItems, payments, tasks, eventDates, decisions, activities } = data;
  const invited = guests.reduce((sum, guest) => sum + guest.numberInvited, 0);
  const confirmed = guests.reduce((sum, guest) => sum + guest.numberConfirmed, 0);
  const declined = guests.filter((guest) => guest.rsvpStatus === "Declined").reduce((sum, guest) => sum + guest.numberInvited, 0);
  const attendance = guestAttendanceEstimate(guests);
  const planned = budgetItems.reduce((sum, item) => sum + item.plannedAmountAgorot, 0) || wedding.budgetAgorot;
  const committed = budgetItems.reduce((sum, item) => sum + item.actualAmountAgorot, 0);
  const paid = budgetItems.reduce((sum, item) => sum + item.paidAmountAgorot, 0) + payments.filter((item) => item.status === "Paid").reduce((sum, item) => sum + item.amountAgorot, 0);
  const dueSoon = paymentsDueSoon(payments, 30);
  const today = new Date().toISOString().slice(0, 10);
  const week = new Date();
  week.setDate(week.getDate() + 7);
  const weekIso = week.toISOString().slice(0, 10);
  const openTasks = tasks.filter((task) => task.status !== "Done");
  const overdueTasks = openTasks.filter((task) => task.dueDate && task.dueDate < today);
  const weekTasks = openTasks.filter((task) => task.dueDate && task.dueDate >= today && task.dueDate <= weekIso);
  const favorite = venues.find((venue) => venue.isFavorite) ?? venues[0];
  const booked = vendors.filter((vendor) => vendor.status === "Booked").length;
  const upcomingDates = eventDates.filter((date) => date.startDate >= today).slice(0, 4);
  const remainingBudget = Math.max(0, planned - committed);

  return (
    <div className="page-stack dashboard-page">
      <PageHeader
        eyebrow="יום ראשון · 9 באוגוסט"
        title="בוקר טוב, הנה התמונה המלאה"
        description={`החתונה מתוכננת ל-${dateRangeLabel(wedding.dateStart, wedding.dateEnd)} · עוד ${daysUntilWedding(wedding.dateStart)} ימים`}
      >
        <Button icon={Plus} onClick={() => onNavigate("tasks")}>משימה חדשה</Button>
      </PageHeader>

      <section className="hero-overview">
        <div className="hero-copy">
          <span className="hero-kicker"><Sparkles size={14} /> השבוע ב-WeddingOS</span>
          <h2>הדבר הבא שיקדם אתכם</h2>
          <p>{overdueTasks.length ? `יש ${overdueTasks.length} משימות שעבר מועדן. כדאי להתחיל מהן ואז לחזור להשוואת האולמות.` : "לתאם את ביקורי האולמות ולהשלים נתונים להשוואת מחיר אמיתי."}</p>
          <button onClick={() => onNavigate("tasks")}>לכל המשימות <ArrowLeft size={16} /></button>
        </div>
        <div className="countdown-orbit">
          <div><strong>{daysUntilWedding(wedding.dateStart)}</strong><span>ימים</span></div>
          <small>עד תחילת חלון החתונה</small>
        </div>
      </section>

      <section className="stat-grid">
        <StatCard icon={UsersRound} label="מוזמנים" value={invited || wedding.expectedGuests} hint={`${confirmed} אישרו · ${declined} לא מגיעים`} tone="green" />
        <StatCard icon={WalletCards} label="תקציב מתוכנן" value={<Money value={planned} compact />} hint={planned ? `${Math.round((committed / planned) * 100)}% התחייבנו` : "טרם הוגדרה מסגרת"} tone="gold" />
        <StatCard icon={Building2} label="אולמות בבדיקה" value={venues.length} hint={favorite ? `מועדף כרגע: ${favorite.name}` : "עוד לא נבחר מועדף"} tone="rose" />
        <StatCard icon={CheckSquare2} label="משימות פתוחות" value={openTasks.length} hint={overdueTasks.length ? `${overdueTasks.length} באיחור · ${weekTasks.length} השבוע` : `${weekTasks.length} השבוע`} />
      </section>

      <section className="dashboard-grid">
        <article className="panel budget-overview">
          <div className="panel-heading"><div><span className="eyebrow">הכסף שלנו</span><h2>מצב התקציב</h2></div><button onClick={() => onNavigate("budgetItems")}>לכל התקציב <ArrowLeft size={15} /></button></div>
          <div className="budget-ring" style={{ "--progress": `${planned ? Math.min(100, (committed / planned) * 100) : 0}%` } as React.CSSProperties}>
            <div><small>נותר</small><strong>{formatMoney(remainingBudget, true)}</strong><span>מתוך {formatMoney(planned, true)}</span></div>
          </div>
          <div className="budget-lines">
            <div><span><i className="dot committed" />התחייבנו</span><strong><Money value={committed} /></strong></div>
            <div><span><i className="dot paid" />שולם</span><strong><Money value={paid} /></strong></div>
            <div><span><i className="dot upcoming" />תשלומים ב-30 יום</span><strong><Money value={dueSoon.reduce((sum, payment) => sum + payment.amountAgorot, 0)} /></strong></div>
          </div>
        </article>

        <article className="panel guest-overview">
          <div className="panel-heading"><div><span className="eyebrow">רשימת האורחים</span><h2>תמונת הגעה</h2></div><button onClick={() => onNavigate("guests")}>לרשימה <ArrowLeft size={15} /></button></div>
          <div className="attendance-number"><strong>{attendance}</strong><span>הערכת הגעה נוכחית</span></div>
          <Progress value={invited ? (confirmed / invited) * 100 : 0} label="אישורים שהתקבלו" />
          <div className="guest-mini-stats">
            <div><strong>{confirmed}</strong><span>אישרו</span></div>
            <div><strong>{Math.max(0, invited - confirmed - declined)}</strong><span>ממתינים</span></div>
            <div><strong>{declined}</strong><span>לא מגיעים</span></div>
          </div>
        </article>

        <article className="panel venue-spotlight">
          <div className="panel-heading"><div><span className="eyebrow">האולם המוביל</span><h2>{favorite?.name ?? "עדיין אין אולם מועדף"}</h2></div><button onClick={() => onNavigate("venues")}>השוואה <ArrowLeft size={15} /></button></div>
          {favorite ? (
            <>
              <div className="venue-location"><Building2 size={16} /><span>{favorite.city || "מיקום טרם הוזן"}</span><StatusBadge value={favorite.status} /></div>
              <div className="venue-price-pair">
                <div><span>מחיר מפורסם לאורח</span><strong>{favorite.pricePerGuestAgorot ? <Money value={favorite.pricePerGuestAgorot} /> : "טרם התקבל"}</strong></div>
                <ArrowLeft size={18} />
                <div className="effective"><span>מחיר אפקטיבי אמיתי</span><strong>{favorite.pricePerGuestAgorot ? <Money value={effectiveVenuePrice(favorite, venueFees, attendance || wedding.expectedGuests)} /> : "דורש נתונים"}</strong></div>
              </div>
              <div className="venue-score-row"><span>ציון משוקלל</span><strong>{venueOverallScore(favorite) ? venueOverallScore(favorite).toFixed(1) : "—"} <small>/ 5</small></strong><span>עלות כוללת משוערת: {favorite.pricePerGuestAgorot ? formatMoney(venueTotalCost(favorite, venueFees)) : "—"}</span></div>
            </>
          ) : <p className="panel-empty">הוסיפו אולמות כדי להתחיל להשוות הצעות.</p>}
        </article>

        <article className="panel upcoming-panel">
          <div className="panel-heading"><div><span className="eyebrow">ממש בקרוב</span><h2>תשלומים ותאריכים</h2></div><button onClick={() => onNavigate("eventDates")}>ליומן <ArrowLeft size={15} /></button></div>
          <div className="timeline-list">
            {dueSoon.slice(0, 2).map((payment) => (
              <button key={payment.id} onClick={() => onNavigate("payments")}>
                <span className="timeline-icon payment"><Banknote size={17} /></span>
                <span><strong>{payment.description}</strong><small>{payment.vendorName || "תשלום"} · {dateLabel(payment.dueDate)}</small></span>
                <Money value={payment.amountAgorot} />
              </button>
            ))}
            {upcomingDates.map((event) => (
              <button key={event.id} onClick={() => onNavigate("eventDates")}>
                <span className="timeline-icon date"><CalendarDays size={17} /></span>
                <span><strong>{event.title}</strong><small>{event.location || event.type} · {dateLabel(event.startDate)}</small></span>
                <ArrowLeft size={15} />
              </button>
            ))}
            {!dueSoon.length && !upcomingDates.length ? <p className="panel-empty">אין תשלומים או פגישות קרובים. שקט טוב.</p> : null}
          </div>
        </article>
      </section>

      <section className="dashboard-lower-grid">
        <article className="panel task-panel">
          <div className="panel-heading"><div><span className="eyebrow">מה עושים עכשיו</span><h2>משימות בעדיפות</h2></div><button onClick={() => onNavigate("tasks")}>הכול <ArrowLeft size={15} /></button></div>
          <div className="task-list-compact">
            {openTasks.slice(0, 4).map((task) => (
              <button key={task.id} onClick={() => onNavigate("tasks")}>
                <span className={`task-check ${task.status === "Done" ? "checked" : ""}`}>{task.status === "Done" ? <CheckCircle2 size={15} /> : null}</span>
                <span><strong>{task.title}</strong><small>{task.assignedTo || "לא הוקצה"} · {dateLabel(task.dueDate)}</small></span>
                <StatusBadge value={task.priority} />
              </button>
            ))}
            {!openTasks.length ? <p className="panel-empty">אין משימות פתוחות. כל הכבוד!</p> : null}
          </div>
        </article>

        <article className="panel decision-panel">
          <div className="panel-heading"><div><span className="eyebrow">לא משאירים פתוח</span><h2>החלטות שמחכות</h2></div><button onClick={() => onNavigate("decisions")}>לכל ההחלטות <ArrowLeft size={15} /></button></div>
          {decisions.filter((decision) => decision.status !== "Decided").slice(0, 2).map((decision) => (
            <button className="decision-row" key={decision.id} onClick={() => onNavigate("decisions")}>
              <span className="decision-icon"><Clock3 size={18} /></span>
              <span><strong>{decision.title}</strong><small>{decision.options.length} אפשרויות · עד {dateLabel(decision.deadline)}</small></span>
              <ArrowLeft size={16} />
            </button>
          ))}
          {!decisions.some((decision) => decision.status !== "Decided") ? <p className="panel-empty">אין החלטות פתוחות כרגע.</p> : null}
        </article>

        <article className="panel activity-panel">
          <div className="panel-heading"><div><span className="eyebrow">מה השתנה</span><h2>פעילות אחרונה</h2></div></div>
          <div className="activity-list">
            {activities.slice(0, 4).map((entry) => <div key={entry.id}><span /><p><strong>{entry.summary}</strong><small>{new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(entry.createdAt))}</small></p></div>)}
          </div>
        </article>
      </section>

      <section className="quick-actions-strip">
        <div><span className="eyebrow">פעולות מהירות</span><h2>מה תרצו להוסיף?</h2></div>
        <div className="quick-action-list">
          <button onClick={() => onNavigate("guests")}><UserPlus size={18} />אורח</button>
          <button onClick={() => onNavigate("venues")}><Building2 size={18} />אולם</button>
          <button onClick={() => onNavigate("vendors")}><Store size={18} />ספק</button>
          <button onClick={() => onNavigate("payments")}><CircleDollarSign size={18} />תשלום</button>
          <button onClick={() => onNavigate("tasks")}><CheckSquare2 size={18} />משימה</button>
          <button onClick={() => onNavigate("documents")}><FileUp size={18} />מסמך</button>
        </div>
      </section>

      <p className="dashboard-footnote"><Store size={14} /> {booked} ספקים נסגרו · {Math.max(0, vendors.length - booked)} עדיין בבדיקה</p>
    </div>
  );
}

