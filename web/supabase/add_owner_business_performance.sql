create or replace function public.get_owner_business_performance(
  target_business_id uuid,
  period_days integer default 30
)
returns table (
  profile_views bigint,
  unique_profile_viewers bigint,
  contact_actions bigint,
  referral_visits bigint,
  new_followers bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  requester uuid := auth.uid();
  period_start timestamptz := now() - make_interval(
    days => least(greatest(coalesce(period_days, 30), 1), 365)
  );
begin
  if requester is null then
    raise exception 'Please sign in to view business performance.'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.businesses
    where id = target_business_id
      and owner_id = requester
      and status = 'published'
  ) then
    raise exception 'Business performance is unavailable for this account.'
      using errcode = '42501';
  end if;

  return query
  select
    count(*) filter (
      where analytics_events.event_type = 'business_profile_view'
    )::bigint as profile_views,
    count(distinct coalesce(
      analytics_events.user_id::text,
      analytics_events.anonymous_id,
      analytics_events.session_id,
      analytics_events.id::text
    )) filter (
      where analytics_events.event_type = 'business_profile_view'
    )::bigint as unique_profile_viewers,
    count(*) filter (
      where analytics_events.event_type = 'contact_click'
    )::bigint as contact_actions,
    count(*) filter (
      where analytics_events.event_type = 'business_profile_view'
        and analytics_events.metadata ->> 'source' = 'business'
    )::bigint as referral_visits,
    (
      select count(*)::bigint
      from public.saved_businesses
      where business_id = target_business_id
        and created_at >= period_start
    ) as new_followers
  from public.analytics_events
  where analytics_events.business_id = target_business_id
    and analytics_events.occurred_at >= period_start;
end;
$$;

revoke all on function public.get_owner_business_performance(uuid, integer) from public;
revoke execute on function public.get_owner_business_performance(uuid, integer) from anon;
grant execute on function public.get_owner_business_performance(uuid, integer) to authenticated;
