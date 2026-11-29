alter table public.cqa_founders_orders
  add column ai_requests_used bigint not null default 0 check (ai_requests_used >= 0),
  add column storage_bytes_used bigint not null default 0 check (storage_bytes_used >= 0);

create function public.cqa_founders_machine_access(p_business_id uuid, p_machine_id uuid)
returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (
    select 1
    from public.cqa_founders_orders o
    join public.cqa_machines m on m.id = o.machine_id and m.business_id = o.business_id
    join public.cqa_businesses b on b.id = o.business_id and b.owner_id = o.user_id
    where o.business_id = p_business_id and (p_machine_id is null or o.machine_id = p_machine_id)
      and o.status = 'active' and o.activated_at <= now() and o.access_ends_at > now()
  );
$$;

create function public.cqa_founders_consume_allowance(
  p_business_id uuid, p_machine_id uuid, p_kind text, p_amount bigint
) returns text
language plpgsql security invoker set search_path = '' as $$
declare
  purchase public.cqa_founders_orders;
begin
  if p_kind is null or p_kind not in ('ai_requests', 'storage_bytes') or coalesce(p_amount, 0) < 1 then
    raise exception 'Invalid founding usage.' using errcode = '22023';
  end if;

  -- Established paid machine access follows its normal entitlement.
  if exists (select 1 from public.cqa_plan_subscriptions s
    where s.business_id = p_business_id and s.status in ('active','trialing')) then
    return 'legacy';
  end if;

  -- The order row serializes usage and refund/activation transitions. The
  -- machine and owner must still match the account that bought the access.
  select o.* into purchase
  from public.cqa_founders_orders o
  join public.cqa_machines m on m.id = o.machine_id and m.business_id = o.business_id
  join public.cqa_businesses b on b.id = o.business_id and b.owner_id = o.user_id
  where o.business_id = p_business_id and (p_machine_id is null or o.machine_id = p_machine_id)
  order by (o.status = 'active' and o.access_ends_at > now()) desc nulls last, o.activated_at desc nulls last, o.id
  limit 1 for update of o;

  if not found then return 'legacy'; end if;
  if purchase.status <> 'active' or purchase.activated_at is null or purchase.activated_at > now()
    or purchase.access_ends_at is null or purchase.access_ends_at <= now() then
    return 'inactive';
  end if;

  if p_kind = 'ai_requests' then
    if purchase.ai_allowance is null or p_amount > purchase.ai_allowance - purchase.ai_requests_used then
      return 'exhausted';
    end if;
    update public.cqa_founders_orders
      set ai_requests_used = ai_requests_used + p_amount where id = purchase.id;
  else
    if purchase.storage_allowance_bytes is null or p_amount > purchase.storage_allowance_bytes - purchase.storage_bytes_used then
      return 'exhausted';
    end if;
    update public.cqa_founders_orders
      set storage_bytes_used = storage_bytes_used + p_amount where id = purchase.id;
  end if;
  return 'founder:' || purchase.id;
end;
$$;

create function public.cqa_founders_restore_storage(p_entitlement_id uuid, p_amount bigint)
returns void language sql security invoker set search_path = '' as $$
  update public.cqa_founders_orders
    set storage_bytes_used = storage_bytes_used - p_amount
    where id = p_entitlement_id and p_amount > 0 and storage_bytes_used >= p_amount;
$$;

revoke all on function public.cqa_founders_machine_access(uuid,uuid) from public, anon, authenticated;
revoke all on function public.cqa_founders_consume_allowance(uuid,uuid,text,bigint) from public, anon, authenticated;
revoke all on function public.cqa_founders_restore_storage(uuid,bigint) from public, anon, authenticated;
grant execute on function public.cqa_founders_machine_access(uuid,uuid) to service_role;
grant execute on function public.cqa_founders_consume_allowance(uuid,uuid,text,bigint) to service_role;
grant execute on function public.cqa_founders_restore_storage(uuid,bigint) to service_role;

-- Closing founder-only storefronts preserves legacy publication and independently paid plans.
create function public.cqa_founders_unpublish_ended()
returns integer language sql security invoker set search_path = '' as $$
  with closed as (
    update public.cqa_machines m
    set status = 'review', updated_at = now()
    from public.cqa_founders_orders o
    join public.cqa_businesses b on b.id = o.business_id and b.owner_id = o.user_id
    where m.id = o.machine_id and m.business_id = o.business_id and m.status = 'live'
      and o.founders_controls_publication
      and (o.status = 'refunded' or o.access_ends_at <= now())
      and not public.cqa_founders_machine_access(o.business_id, m.id)
      and not exists (
        select 1 from public.cqa_plan_subscriptions s
        where s.business_id = o.business_id and s.status in ('active','trialing')
      )
    returning m.id
  )
  select count(*)::integer from closed;
$$;

revoke all on function public.cqa_founders_unpublish_ended() from public, anon, authenticated;
grant execute on function public.cqa_founders_unpublish_ended() to service_role;
