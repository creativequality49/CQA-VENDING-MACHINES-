-- Founding purchases use the platform Stripe webhook. The order is also the provisioning queue item.
create table public.cqa_founders_packages (
  id text primary key,
  amount_cents integer not null check (amount_cents > 0),
  access_months integer not null check (access_months >= 0),
  capacity integer check (capacity > 0),
  estimated_delivery date,
  ai_allowance integer check (ai_allowance >= 0),
  storage_allowance_bytes bigint check (storage_allowance_bytes >= 0),
  check ((access_months = 0) = (capacity is null))
);

insert into public.cqa_founders_packages (id, amount_cents, access_months, capacity) values
  ('starter', 7900, 3, 25), ('growth', 14900, 6, 10),
  ('partner', 59900, 12, 5), ('launch-kit', 2900, 0, null);

create table public.cqa_founders_readiness (
  mode text primary key check (mode in ('test', 'live')),
  checkout_verified_at timestamptz,
  fulfilment_verified_at timestamptz,
  downloads_verified_at timestamptz,
  refunds_verified_at timestamptz,
  delivery_verified_at timestamptz,
  evidence_reference text not null check (length(trim(evidence_reference)) > 0)
);

create table public.cqa_founders_assets (
  id uuid primary key default gen_random_uuid(),
  version text not null unique check (version ~ '^[A-Za-z0-9._-]{1,64}$'),
  object_path text not null unique check (object_path like 'launch-kit/%'),
  filename text not null check (filename !~ '[/\\]' and length(filename) between 1 and 160),
  sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
  verified_at timestamptz,
  enabled boolean not null default false,
  check (not enabled or verified_at is not null)
);
create unique index cqa_founders_one_enabled_asset on public.cqa_founders_assets(enabled) where enabled;

insert into storage.buckets (id, name, public)
values ('cqa-founders-private', 'cqa-founders-private', false);

create table public.cqa_founders_reservations (
  id uuid primary key default gen_random_uuid(),
  package_id text not null references public.cqa_founders_packages,
  user_id uuid not null references auth.users,
  email text not null,
  status text not null default 'reserved' check (status in ('reserved', 'converted', 'cancelled')),
  created_at timestamptz not null default now(),
  unique (package_id, user_id)
);
create index cqa_founders_reservations_by_user on public.cqa_founders_reservations(user_id, created_at desc);

create table public.cqa_founders_orders (
  id uuid primary key default gen_random_uuid(),
  package_id text not null references public.cqa_founders_packages,
  user_id uuid not null references auth.users,
  email text not null,
  reservation_id uuid references public.cqa_founders_reservations,
  asset_id uuid references public.cqa_founders_assets,
  business_id uuid references public.cqa_businesses,
  machine_id uuid references public.cqa_machines,
  machine_slug text,
  founders_controls_publication boolean not null default false,
  mode text not null check (mode in ('test', 'live')),
  status text not null default 'checkout_pending' check (status in (
    'checkout_pending','awaiting_payment','queued','provisioning','active','delivered','refund_pending','refunded','cancelled'
  )),
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'aud' check (currency = 'aud'),
  refunded_cents integer not null default 0 check (refunded_cents between 0 and amount_cents),
  access_months integer not null,
  estimated_delivery date not null,
  ai_allowance integer,
  storage_allowance_bytes bigint,
  disclosure_version text not null,
  stripe_session_id text unique,
  stripe_payment_intent_id text unique,
  stripe_refund_id text unique,
  checkout_return_origin text,
  stripe_payment_method_configuration text,
  paid_at timestamptz,
  activated_at timestamptz,
  access_ends_at timestamptz,
  support_note text,
  created_at timestamptz not null default now(),
  check ((asset_id is not null) = (access_months = 0))
);
create unique index cqa_founders_one_current_order on public.cqa_founders_orders(package_id, user_id)
  where status not in ('refunded', 'cancelled');
create unique index cqa_founders_one_order_per_machine on public.cqa_founders_orders(machine_id) where machine_id is not null and status <> 'refunded';
create index cqa_founders_orders_by_user on public.cqa_founders_orders(user_id, created_at desc);
create index cqa_founders_provisioning_queue on public.cqa_founders_orders(status, paid_at) where paid_at is not null;

create table public.cqa_founders_outbox (
  id uuid primary key default gen_random_uuid(),
  notification_key text not null unique,
  order_id uuid references public.cqa_founders_orders,
  email text not null,
  kind text not null check (kind in ('reserved','confirmed','onboarding','refunded')),
  package_id text not null references public.cqa_founders_packages,
  created_at timestamptz not null default now(),
  available_at timestamptz not null default now(),
  claim_token uuid,
  attempts integer not null default 0,
  sent_at timestamptz
);
create index cqa_founders_outbox_pending on public.cqa_founders_outbox(available_at) where sent_at is null;

do $$
declare
  relation text;
begin
  foreach relation in array array['packages','readiness','assets','reservations','orders','outbox'] loop
    execute format('alter table public.%I enable row level security', 'cqa_founders_' || relation);
    execute format('revoke all on table public.%I from public, anon, authenticated', 'cqa_founders_' || relation);
    execute format('grant select, insert, update, delete on table public.%I to service_role', 'cqa_founders_' || relation);
  end loop;
end;
$$;

-- Customer access goes through verified server-side account scopes. Service invoker
-- routines below coordinate state; the browser has no direct table or RPC access.
create function public.cqa_founders_availability()
returns table(package_id text, available bigint)
language sql stable security invoker set search_path = '' as $$
  select p.id, case when p.capacity is null then null else greatest(0,
    p.capacity - (select count(*) from public.cqa_founders_orders o where o.package_id = p.id and o.status not in ('cancelled','refunded'))
    - (select count(*) from public.cqa_founders_reservations r where r.package_id = p.id and r.status = 'reserved'))
  end from public.cqa_founders_packages p;
$$;

create function public.cqa_founders_reserve(p_package_id text, p_user_id uuid, p_email text)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  reservation public.cqa_founders_reservations;
begin
  perform 1 from public.cqa_founders_packages where id = p_package_id and capacity is not null for update;
  if not found then raise exception 'This package does not offer reservations.' using errcode = '22023'; end if;
  select * into reservation from public.cqa_founders_reservations where package_id = p_package_id and user_id = p_user_id;
  if reservation.status in ('reserved', 'converted') then return; end if;
  if exists(select 1 from public.cqa_founders_orders where package_id = p_package_id and user_id = p_user_id and status not in ('cancelled','refunded')) then
    raise exception 'You already have an order for this package.';
  end if;
  if (select available from public.cqa_founders_availability() where package_id = p_package_id) = 0 then
    raise exception 'This package has no remaining places.';
  end if;
  insert into public.cqa_founders_reservations(package_id, user_id, email)
    values(p_package_id, p_user_id, p_email)
    on conflict (package_id,user_id) do update set status = 'reserved', email = excluded.email
    returning * into reservation;
  insert into public.cqa_founders_outbox(notification_key, email, kind, package_id)
    values ('reserved/' || reservation.id, p_email, 'reserved', p_package_id) on conflict do nothing;
end;
$$;

create function public.cqa_founders_hold(
  p_package_id text, p_user_id uuid, p_email text, p_mode text, p_disclosure text,
  p_origin text default null, p_payment_method_configuration text default null, p_estimated_delivery date default null
) returns public.cqa_founders_orders language plpgsql security invoker set search_path = '' as $$
declare
  offer public.cqa_founders_packages;
  reservation_id uuid;
  asset_id uuid;
  purchase public.cqa_founders_orders;
begin
  select * into offer from public.cqa_founders_packages where id = p_package_id for update;
  if not found then raise exception 'Package not found.' using errcode = '22023'; end if;
  if not exists (
    select 1 from public.cqa_founders_readiness where mode = p_mode
      and checkout_verified_at <= now() and fulfilment_verified_at <= now()
      and downloads_verified_at <= now() and refunds_verified_at <= now()
      and delivery_verified_at <= now()
  ) or (offer.access_months > 0 and
    (offer.estimated_delivery is null or offer.estimated_delivery < current_date or offer.ai_allowance is null or offer.storage_allowance_bytes is null)) then
    raise exception 'Checkout is paused during delivery verification.';
  end if;
  if p_estimated_delivery is not null and p_estimated_delivery <> coalesce(offer.estimated_delivery, current_date) then
    raise exception 'The delivery estimate changed. Refresh the package details before continuing.';
  end if;
  select * into purchase from public.cqa_founders_orders
    where package_id = p_package_id and user_id = p_user_id and status not in ('cancelled','refunded');
  if found then
    if purchase.status in ('checkout_pending','awaiting_payment') and purchase.mode = p_mode then return purchase; end if;
    raise exception 'You already have an order for this package.';
  end if;
  if offer.capacity is null then
    select id into asset_id from public.cqa_founders_assets where enabled and verified_at <= now() for share;
    if not found then raise exception 'The verified Launch Kit is unavailable.'; end if;
  else
    select id into reservation_id from public.cqa_founders_reservations
      where package_id = p_package_id and user_id = p_user_id and status = 'reserved';
    if reservation_id is null and (select available from public.cqa_founders_availability() where package_id = p_package_id) = 0 then
      raise exception 'This package has no remaining places.';
    end if;
    update public.cqa_founders_reservations set status = 'converted' where id = reservation_id;
  end if;
  insert into public.cqa_founders_orders (
    package_id,user_id,email,reservation_id,asset_id,mode,amount_cents,access_months,estimated_delivery,
    ai_allowance,storage_allowance_bytes,disclosure_version,checkout_return_origin,stripe_payment_method_configuration
  ) values (
    p_package_id,p_user_id,p_email,reservation_id,asset_id,p_mode,offer.amount_cents,offer.access_months,coalesce(offer.estimated_delivery,current_date),
    offer.ai_allowance,offer.storage_allowance_bytes,p_disclosure,p_origin,p_payment_method_configuration
  ) returning * into purchase;
  return purchase;
end;
$$;

create function public.cqa_founders_apply_checkout(
  p_order_id uuid, p_session_id text, p_payment_intent_id text, p_mode text,
  p_amount_cents integer, p_currency text, p_action text, p_refunded_cents integer default null
) returns void language plpgsql security invoker set search_path = '' as $$
declare
  purchase public.cqa_founders_orders;
begin
  -- Package first, then its order. Reservation and hold use the same lock order.
  perform 1 from public.cqa_founders_packages where id = (
    select package_id from public.cqa_founders_orders where id = p_order_id
  ) for update;
  select * into purchase from public.cqa_founders_orders where id = p_order_id for update;
  if not found or purchase.mode is distinct from p_mode or purchase.amount_cents is distinct from p_amount_cents
    or purchase.currency is distinct from p_currency or nullif(p_session_id,'') is null
    or (purchase.stripe_session_id is not null and purchase.stripe_session_id <> p_session_id)
    or (purchase.stripe_payment_intent_id is not null and p_payment_intent_id is not null
      and purchase.stripe_payment_intent_id <> p_payment_intent_id) then
    raise exception 'Checkout does not match this founding order.' using errcode = '22023';
  end if;
  if p_action not in ('bind','awaiting','paid','expire','refund','partial_refund') then
    raise exception 'Unknown checkout transition.' using errcode = '22023';
  end if;
  if p_action in ('paid','refund') and nullif(p_payment_intent_id,'') is null then
    raise exception 'A payment intent is required.' using errcode = '22023';
  end if;
  if purchase.status in ('refunded','cancelled') then return; end if;
  update public.cqa_founders_orders set stripe_session_id = p_session_id,
    stripe_payment_intent_id = coalesce(p_payment_intent_id, stripe_payment_intent_id) where id = p_order_id;

  if p_action = 'awaiting' and purchase.status = 'checkout_pending' then
    update public.cqa_founders_orders set status = 'awaiting_payment' where id = p_order_id;
  elsif p_action = 'expire' and purchase.status in ('checkout_pending','awaiting_payment') then
    update public.cqa_founders_orders set status = 'cancelled' where id = p_order_id;
    update public.cqa_founders_reservations set status = 'reserved' where id = purchase.reservation_id;
  elsif p_action = 'paid' and purchase.status in ('checkout_pending','awaiting_payment') then
    update public.cqa_founders_orders
      set status = case when asset_id is null then 'queued' else 'delivered' end, paid_at = now()
      where id = p_order_id;
    insert into public.cqa_founders_outbox(notification_key,order_id,email,kind,package_id)
      values ('confirmed/' || p_order_id,p_order_id,purchase.email,'confirmed',purchase.package_id) on conflict do nothing;
  elsif p_action = 'partial_refund' then
    update public.cqa_founders_orders set refunded_cents = greatest(refunded_cents, p_refunded_cents) where id = p_order_id;
  elsif p_action = 'refund' then
    update public.cqa_founders_orders set status = 'refunded', paid_at = coalesce(paid_at,now()),
      refunded_cents = amount_cents where id = p_order_id;
    insert into public.cqa_founders_outbox(notification_key,order_id,email,kind,package_id)
      values ('refunded/' || p_order_id,p_order_id,purchase.email,'refunded',purchase.package_id) on conflict do nothing;
  end if;
end;
$$;

-- Called only after checking Stripe for an unbound session in the hold's creation window.
create function public.cqa_founders_release_unbound(p_order_id uuid)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  restored_reservation uuid;
begin
  perform 1 from public.cqa_founders_packages where id = (
    select package_id from public.cqa_founders_orders where id = p_order_id
  ) for update;
  update public.cqa_founders_orders set status = 'cancelled'
    where id = p_order_id and status = 'checkout_pending' and stripe_session_id is null
      and created_at <= now() - interval '2 hours 10 minutes'
    returning reservation_id into restored_reservation;
  update public.cqa_founders_reservations set status = 'reserved' where id = restored_reservation;
end;
$$;

create function public.cqa_founders_work_order(
  p_order_id uuid, p_action text, p_machine_id uuid default null,
  p_note text default null, p_delivery_date date default null
) returns void language plpgsql security invoker set search_path = '' as $$
declare
  purchase public.cqa_founders_orders;
  workspace_id uuid;
  workspace_machine_slug text;
  workspace_machine_status text;
begin
  select * into purchase from public.cqa_founders_orders where id = p_order_id for update;
  if not found then raise exception 'Order not found.' using errcode = '22023'; end if;
  if p_action = 'note' then
    update public.cqa_founders_orders set support_note = coalesce(p_note,support_note),
      estimated_delivery = coalesce(p_delivery_date,estimated_delivery) where id = p_order_id;
  elsif p_action = 'start' and purchase.status = 'provisioning' then
    return;
  elsif p_action = 'start' and purchase.status = 'queued' then
    update public.cqa_founders_orders set status = 'provisioning' where id = p_order_id;
  elsif p_action = 'activate' and purchase.status = 'active' and purchase.machine_id = p_machine_id then
    return;
  elsif p_action = 'activate' and purchase.status in ('queued','provisioning') then
    select b.id,m.slug,m.status into workspace_id,workspace_machine_slug,workspace_machine_status from public.cqa_machines m
      join public.cqa_businesses b on b.id = m.business_id
      where m.id = p_machine_id and b.owner_id = purchase.user_id and m.status in ('draft','review','live') and b.status in ('draft','review','live')
      for share of m,b;
    if not found then raise exception 'Select a workspace owned by this customer.'; end if;
    update public.cqa_founders_orders set status = 'active', machine_id = p_machine_id,
      machine_slug = workspace_machine_slug, business_id = workspace_id, activated_at = now(),
      founders_controls_publication = workspace_machine_status <> 'live' or exists (
        select 1 from public.cqa_founders_orders prior
          where prior.machine_id = p_machine_id and prior.founders_controls_publication
      ),
      access_ends_at = now() + pg_catalog.make_interval(months => purchase.access_months) where id = p_order_id;
    insert into public.cqa_founders_outbox(notification_key,order_id,email,kind,package_id)
      values ('onboarding/' || p_order_id,p_order_id,purchase.email,'onboarding',purchase.package_id) on conflict do nothing;
  elsif p_action = 'refund' and purchase.status in ('queued','provisioning','active','delivered','refund_pending') then
    update public.cqa_founders_orders set status = 'refund_pending' where id = p_order_id;
  else
    raise exception 'That action is unavailable for this order.';
  end if;
end;
$$;


create function public.cqa_founders_cancel_reservation(p_reservation_id uuid)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from public.cqa_founders_packages where id = (
    select package_id from public.cqa_founders_reservations where id = p_reservation_id
  ) for update;
  update public.cqa_founders_reservations set status = 'cancelled'
    where id = p_reservation_id and status = 'reserved';
  if not found and not exists (
    select 1 from public.cqa_founders_reservations where id = p_reservation_id and status = 'cancelled'
  ) then raise exception 'This reservation cannot be cancelled.'; end if;
end;
$$;

create function public.cqa_founders_claim_mail(p_limit integer)
returns setof public.cqa_founders_outbox language sql security invoker set search_path = '' as $$
  with pending as (
    select id from public.cqa_founders_outbox
    where sent_at is null and available_at <= now()
    order by created_at limit least(greatest(p_limit,1),50) for update skip locked
  )
  update public.cqa_founders_outbox jobs
    set claim_token = gen_random_uuid(), attempts = attempts + 1, available_at = now() + interval '5 minutes'
    from pending where jobs.id = pending.id returning jobs.*;
$$;

create function public.cqa_founders_revenue()
returns table(mode text, gross_cents bigint, refunded_cents bigint)
language sql stable security invoker set search_path = '' as $$
  select o.mode,coalesce(sum(o.amount_cents),0),coalesce(sum(o.refunded_cents),0)
  from public.cqa_founders_orders o where o.paid_at is not null group by o.mode;
$$;

do $$
declare
  signature regprocedure;
begin
  for signature in
    select p.oid::regprocedure from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'cqa_founders_%'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', signature);
    execute format('grant execute on function %s to service_role', signature);
  end loop;
end;
$$;
