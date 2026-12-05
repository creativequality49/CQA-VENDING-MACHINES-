-- Requires the existing cqa_ai_core schema. The lock and insert share one transaction.
create or replace function public.cqa_admit_ai_run(
  p_business uuid, p_user uuid, p_agent text, p_model text, p_excerpt text,
  p_metadata jsonb, p_hourly_limit integer
) returns uuid language plpgsql security invoker set search_path = pg_catalog as $$
declare
  v_id uuid;
begin
  if p_hourly_limit is null or p_hourly_limit not between 1 and 10000 then
    raise exception 'Invalid hourly limit';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_business::text, 0));
  if (select count(*) from public.cqa_ai_runs where business_id = p_business
      and created_at >= now() - interval '1 hour') >= p_hourly_limit then
    return null;
  end if;
  insert into public.cqa_ai_runs(business_id,user_id,agent_key,model,request_excerpt,metadata,status)
  values (p_business,p_user,p_agent,p_model,left(p_excerpt,1000),p_metadata,'running')
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.cqa_admit_ai_run(uuid,uuid,text,text,text,jsonb,integer) from public, anon, authenticated;
grant execute on function public.cqa_admit_ai_run(uuid,uuid,text,text,text,jsonb,integer) to service_role;
