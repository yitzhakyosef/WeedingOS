-- WeddingOS production schema for Supabase/PostgreSQL.
-- Dates use PostgreSQL DATE (canonical ISO internally); the application renders and exports DD/MM/YYYY.

create table if not exists public.users (
  id text primary key, email text not null unique, display_name text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.weddings (
  id text primary key, name text not null, date_start date, date_end date,
  expected_guests integer not null default 0 check (expected_guests >= 0),
  budget_agorot bigint not null default 0 check (budget_agorot >= 0),
  currency text not null default 'ILS', language text not null default 'he',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.wedding_members (
  id text primary key, wedding_id text not null references public.weddings(id) on delete cascade,
  user_id text not null references public.users(id) on delete cascade, role text not null default 'owner',
  created_at timestamptz not null default now(), unique(wedding_id, user_id)
);

create table if not exists public.guest_groups (
  id text primary key, wedding_id text not null references public.weddings(id) on delete cascade,
  name text not null, notes text not null default '', created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.guests (
  id text primary key, wedding_id text not null references public.weddings(id) on delete cascade,
  guest_group_id text references public.guest_groups(id) on delete set null,
  family_name text not null default '', group_name text not null default '', first_name text not null,
  last_name text not null default '', side text not null default 'Mutual' check (side in ('Groom','Bride','Mutual')),
  relationship text not null default '', phone text not null default '', email text not null default '',
  number_invited integer not null default 1 check (number_invited >= 0),
  number_confirmed integer not null default 0 check (number_confirmed >= 0),
  rsvp_status text not null default 'Not contacted', adults integer not null default 1 check (adults >= 0),
  children integer not null default 0 check (children >= 0), special_meal text not null default '',
  accessibility_needs text not null default '', transport_needed boolean not null default false,
  notes text not null default '', table_number text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.venues (
  id text primary key, wedding_id text not null references public.weddings(id) on delete cascade,
  name text not null, city text not null default '', address text not null default '', contact_person text not null default '',
  phone text not null default '', email text not null default '', website text not null default '',
  minimum_guests integer not null default 0 check (minimum_guests >= 0), maximum_guests integer not null default 0 check (maximum_guests >= 0),
  price_per_guest_agorot bigint not null default 0 check (price_per_guest_agorot >= 0), minimum_commitment integer not null default 0 check (minimum_commitment >= 0),
  supplier_meal_price_agorot bigint not null default 0 check (supplier_meal_price_agorot >= 0), child_meal_price_agorot bigint not null default 0 check (child_meal_price_agorot >= 0),
  vat_included boolean not null default false,
  rating_price integer not null default 0 check (rating_price between 0 and 5), rating_food integer not null default 0 check (rating_food between 0 and 5),
  rating_service integer not null default 0 check (rating_service between 0 and 5), rating_location integer not null default 0 check (rating_location between 0 and 5),
  rating_parking integer not null default 0 check (rating_parking between 0 and 5), rating_appearance integer not null default 0 check (rating_appearance between 0 and 5),
  rating_accessibility integer not null default 0 check (rating_accessibility between 0 and 5), rating_winter integer not null default 0 check (rating_winter between 0 and 5),
  rating_contract integer not null default 0 check (rating_contract between 0 and 5), rating_value integer not null default 0 check (rating_value between 0 and 5),
  is_favorite boolean not null default false, status text not null default 'Evaluating', notes text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.venue_fees (
  id text primary key, wedding_id text not null references public.weddings(id) on delete cascade,
  venue_id text not null references public.venues(id) on delete cascade, name text not null,
  amount_agorot bigint not null default 0 check (amount_agorot >= 0), mandatory boolean not null default true,
  notes text not null default '', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.venue_checklist_items (
  id text primary key, wedding_id text not null references public.weddings(id) on delete cascade,
  venue_id text not null references public.venues(id) on delete cascade, section text not null, label text not null,
  answer text not null default '', completed boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.vendors (
  id text primary key, wedding_id text not null references public.weddings(id) on delete cascade,
  vendor_name text not null, category text not null, contact_person text not null default '', phone text not null default '',
  email text not null default '', website text not null default '', quoted_price_agorot bigint not null default 0 check (quoted_price_agorot >= 0),
  agreed_price_agorot bigint not null default 0 check (agreed_price_agorot >= 0), deposit_agorot bigint not null default 0 check (deposit_agorot >= 0),
  amount_paid_agorot bigint not null default 0 check (amount_paid_agorot >= 0), payment_due_date date,
  status text not null default 'Researching', rating integer not null default 0 check (rating between 0 and 5), notes text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.budget_items (
  id text primary key, wedding_id text not null references public.weddings(id) on delete cascade,
  category text not null, description text not null, planned_amount_agorot bigint not null default 0 check (planned_amount_agorot >= 0),
  actual_amount_agorot bigint not null default 0 check (actual_amount_agorot >= 0), paid_amount_agorot bigint not null default 0 check (paid_amount_agorot >= 0),
  vendor_id text references public.vendors(id) on delete set null, vendor_name text not null default '', due_date date,
  notes text not null default '', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.documents (
  id text primary key, wedding_id text not null references public.weddings(id) on delete cascade,
  storage_key text not null default '', file_name text not null default '', title text not null, type text not null default 'Other',
  mime_type text not null default 'application/octet-stream', size_bytes bigint not null default 0 check (size_bytes >= 0),
  linked_vendor_id text references public.vendors(id) on delete set null, linked_venue_id text references public.venues(id) on delete set null,
  uploaded_at timestamptz not null default now(), notes text not null default ''
);

create table if not exists public.payments (
  id text primary key, wedding_id text not null references public.weddings(id) on delete cascade,
  vendor_id text references public.vendors(id) on delete set null, vendor_name text not null default '', description text not null,
  amount_agorot bigint not null default 0 check (amount_agorot >= 0), payment_date date, due_date date,
  payment_method text not null default '', status text not null default 'Upcoming',
  receipt_document_id text references public.documents(id) on delete set null, notes text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id text primary key, wedding_id text not null references public.weddings(id) on delete cascade,
  title text not null, category text not null default 'General', description text not null default '', assigned_to text not null default '',
  priority text not null default 'Medium', due_date date, status text not null default 'To Do',
  linked_vendor_id text references public.vendors(id) on delete set null, linked_venue_id text references public.venues(id) on delete set null,
  notes text not null default '', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.event_dates (
  id text primary key, wedding_id text not null references public.weddings(id) on delete cascade,
  title text not null, type text not null default 'Other', start_date date not null, end_date date,
  start_time text not null default '', location text not null default '', linked_vendor_id text references public.vendors(id) on delete set null,
  linked_venue_id text references public.venues(id) on delete set null, notes text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.notes (
  id text primary key, wedding_id text not null references public.weddings(id) on delete cascade,
  title text not null, category text not null default 'General', body text not null default '', pinned boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.decisions (
  id text primary key, wedding_id text not null references public.weddings(id) on delete cascade,
  title text not null, deadline date, status text not null default 'Open', notes text not null default '', final_option_id text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.decision_options (
  id text primary key, decision_id text not null references public.decisions(id) on delete cascade,
  label text not null, notes text not null default '', selected boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.activity_log (
  id text primary key, wedding_id text not null references public.weddings(id) on delete cascade,
  entity_type text not null, entity_id text not null, action text not null, summary text not null,
  created_at timestamptz not null default now()
);

create index if not exists guests_wedding_idx on public.guests(wedding_id);
create index if not exists guests_rsvp_idx on public.guests(wedding_id, rsvp_status);
create index if not exists venues_wedding_idx on public.venues(wedding_id);
create index if not exists venue_fees_venue_idx on public.venue_fees(venue_id);
create index if not exists venue_checklist_venue_idx on public.venue_checklist_items(venue_id);
create index if not exists vendors_wedding_idx on public.vendors(wedding_id);
create index if not exists budget_wedding_idx on public.budget_items(wedding_id);
create index if not exists payments_due_idx on public.payments(wedding_id, due_date, status);
create index if not exists tasks_due_idx on public.tasks(wedding_id, due_date, status);
create index if not exists dates_start_idx on public.event_dates(wedding_id, start_date);
create index if not exists documents_wedding_idx on public.documents(wedding_id, type);
create index if not exists notes_wedding_idx on public.notes(wedding_id, pinned);
create index if not exists decisions_wedding_idx on public.decisions(wedding_id, status);
create index if not exists activity_wedding_idx on public.activity_log(wedding_id, created_at desc);

alter table public.users enable row level security;
alter table public.weddings enable row level security;
alter table public.wedding_members enable row level security;
alter table public.guest_groups enable row level security;
alter table public.guests enable row level security;
alter table public.venues enable row level security;
alter table public.venue_fees enable row level security;
alter table public.venue_checklist_items enable row level security;
alter table public.vendors enable row level security;
alter table public.budget_items enable row level security;
alter table public.documents enable row level security;
alter table public.payments enable row level security;
alter table public.tasks enable row level security;
alter table public.event_dates enable row level security;
alter table public.notes enable row level security;
alter table public.decisions enable row level security;
alter table public.decision_options enable row level security;
alter table public.activity_log enable row level security;

insert into storage.buckets (id, name, public, file_size_limit)
values ('wedding-documents', 'wedding-documents', false, 15728640)
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit;
