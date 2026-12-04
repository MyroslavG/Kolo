-- Private Feed activity, personalized discovery, saved events and retention reporting.
create schema if not exists kolo_private;
revoke all on schema kolo_private from public, anon, authenticated;

create table if not exists public.feed_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.feed_posts(id) on delete cascade,
  comment_id uuid not null references public.feed_post_comments(id) on delete cascade,
  kind text not null check (kind in ('reply', 'points')),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (comment_id, kind)
);

create index if not exists feed_activity_user_created_idx
  on public.feed_activity (user_id, created_at desc);
create index if not exists feed_activity_post_idx on public.feed_activity (post_id);

alter table public.feed_activity enable row level security;
revoke all on public.feed_activity from anon, authenticated;
grant select on public.feed_activity to authenticated;

drop policy if exists feed_activity_read_own on public.feed_activity;
create policy feed_activity_read_own on public.feed_activity for select to authenticated
using (
  user_id = (select auth.uid())
  and exists (select 1 from public.feed_posts p where p.id = post_id and p.status = 'published')
);

create or replace function public.mark_feed_activity_read(target_post_id uuid, visible_comment_ids uuid[])
returns void language sql security definer set search_path = ''
as $$
  update public.feed_activity a
  set read_at = now()
  where a.user_id = (select auth.uid())
    and a.post_id = target_post_id
    and a.comment_id = any(visible_comment_ids)
    and a.read_at is null
    and exists (select 1 from public.feed_posts p where p.id = a.post_id and p.status = 'published');
$$;

revoke all on function public.mark_feed_activity_read(uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.mark_feed_activity_read(uuid, uuid[]) to authenticated;

create or replace function kolo_private.queue_feed_activity()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  request_id uuid;
  reply_id uuid;
  recipient uuid;
  activity_kind text;
  activity_id uuid;
  use_english boolean;
  is_recent_reply boolean;
begin
  if tg_table_name = 'feed_post_comments' then
    request_id := new.post_id;
    reply_id := new.id;
    activity_kind := 'reply';
    select p.author_id into recipient
    from public.feed_posts p
    where p.id = request_id and p.post_kind = 'request' and p.status = 'published'
      and p.author_id <> new.author_id;
  else
    request_id := new.request_post_id;
    reply_id := new.source_comment_id;
    activity_kind := 'points';
    select c.author_id into recipient
    from public.feed_post_comments c
    join public.feed_posts p on p.id = c.post_id
    where c.id = reply_id and p.id = request_id and p.status = 'published'
      and p.post_kind = 'request' and c.helpful_at is not null
      and c.author_id = new.user_id and c.author_id <> p.author_id;
  end if;

  if recipient is null then
    return new;
  end if;

  if activity_kind = 'reply' then
    -- Serialize the push decision for replies to the same request.
    perform pg_advisory_xact_lock(hashtextextended(request_id::text, 0));
    select exists (
      select 1 from public.feed_activity a
      where a.post_id = request_id and a.user_id = recipient and a.kind = 'reply'
        and a.created_at >= now() - interval '10 minutes'
    ) into is_recent_reply;
  end if;

  insert into public.feed_activity (user_id, post_id, comment_id, kind)
  values (recipient, request_id, reply_id, activity_kind)
  on conflict (comment_id, kind) do nothing
  returning id into activity_id;

  if activity_id is null or coalesce(is_recent_reply, false) then
    return new;
  end if;

  select t.locale = 'en' into use_english
  from public.push_notification_tokens t
  where t.user_id = recipient and t.enabled and t.revoked_at is null
  order by t.last_registered_at desc limit 1;

  if not found then
    return new;
  end if;

  begin
    perform public.send_expo_push_to_user(
      recipient, 'Kolo',
      case
        when activity_kind = 'reply' and use_english then 'Someone replied to your request.'
        when activity_kind = 'reply' then 'На ваш запит відповіли.'
        when use_english then 'Your recommendation earned 10 Kolo Points.'
        else 'Ваша рекомендація отримала 10 Kolo Points.'
      end,
      jsonb_build_object('type', 'feed', 'postId', request_id, 'commentId', reply_id,
        'url', '/feed?post=' || request_id || '#comment-' || reply_id),
      'feed_activity', activity_id
    );
  exception when others then
    raise warning 'Feed push could not be queued (SQLSTATE %)', sqlstate;
  end;
  return new;
end;
$$;
revoke all on function kolo_private.queue_feed_activity() from public, anon, authenticated;

drop trigger if exists feed_comment_queue_activity on public.feed_post_comments;
create trigger feed_comment_queue_activity after insert on public.feed_post_comments
for each row execute function kolo_private.queue_feed_activity();

drop trigger if exists points_queue_activity on public.kolo_points_ledger;
create trigger points_queue_activity after insert on public.kolo_points_ledger
for each row execute function kolo_private.queue_feed_activity();

-- Keep matching private while exposing each user's own public results on Home.
drop policy if exists "Saved search notification deliveries stay private" on public.saved_search_notifications;
drop policy if exists saved_search_matches_read_own on public.saved_search_notifications;
create policy saved_search_matches_read_own on public.saved_search_notifications
for select to authenticated using (user_id = (select auth.uid()));
grant select on public.saved_search_notifications to authenticated;
create index if not exists saved_search_matches_user_created_idx
  on public.saved_search_notifications (user_id, created_at desc);

create or replace function public.get_kolo_home_updates()
returns table (
  kind text, business_slug text, business_name text, content_id uuid,
  title text, created_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  (
    select 'match'::text, b.slug, b.name, i.id, coalesce(i.title, b.name), n.created_at
    from public.saved_search_notifications n
    join public.businesses b on b.id = n.business_id and b.status = 'published'
    left join public.business_content_items i on i.id = n.content_item_id and i.status = 'published'
    where n.user_id = (select auth.uid()) and n.created_at >= now() - interval '30 days'
      and (n.content_item_id is null or (i.id is not null
        and (i.content_type <> 'event' or i.starts_at > now())
        and (i.content_type <> 'product' or i.is_available)))
    order by n.created_at desc, n.id limit 6
  )
  union all
  (
    select 'following'::text, b.slug, b.name, i.id, i.title, i.created_at
    from public.saved_businesses s
    join public.businesses b on b.id = s.business_id and b.status = 'published'
    join public.business_content_items i on i.registration_id = b.registration_id
      and i.status = 'published'
    where s.user_id = (select auth.uid())
      and i.created_at >= greatest(s.created_at, now() - interval '30 days')
      and (i.content_type = 'service' or (i.content_type = 'event' and i.starts_at > now()))
    order by i.created_at desc, i.id limit 6
  );
$$;
revoke all on function public.get_kolo_home_updates() from public, anon, authenticated;
grant execute on function public.get_kolo_home_updates() to authenticated;

create table if not exists public.saved_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  content_item_id uuid not null references public.business_content_items(id) on delete cascade,
  reminder_enabled boolean not null default false,
  reminded_for timestamptz,
  primary key (user_id, content_item_id)
);
create index if not exists saved_events_content_idx on public.saved_events (content_item_id);
create index if not exists published_event_start_idx on public.business_content_items (starts_at)
  where content_type = 'event' and status = 'published';

alter table public.saved_events enable row level security;
revoke all on public.saved_events from anon, authenticated;
grant select, delete on public.saved_events to authenticated;
grant insert (user_id, content_item_id, reminder_enabled), update (reminder_enabled)
  on public.saved_events to authenticated;

drop policy if exists saved_events_read_own on public.saved_events;
create policy saved_events_read_own on public.saved_events for select to authenticated
using (user_id = (select auth.uid()));
drop policy if exists saved_events_insert_own on public.saved_events;
create policy saved_events_insert_own on public.saved_events for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.business_content_items i
    join public.businesses b on b.registration_id = i.registration_id and b.status = 'published'
    where i.id = content_item_id and i.content_type = 'event'
      and i.status = 'published' and i.starts_at > now()
  )
);
drop policy if exists saved_events_update_own on public.saved_events;
create policy saved_events_update_own on public.saved_events for update to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists saved_events_delete_own on public.saved_events;
create policy saved_events_delete_own on public.saved_events for delete to authenticated
using (user_id = (select auth.uid()));

create or replace function kolo_private.send_event_reminders()
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  reminder record;
  total integer := 0;
begin
  for reminder in
    select s.user_id, s.content_item_id, i.title, i.starts_at, b.id as business_id,
      b.slug, device.locale
    from public.business_content_items i
    join public.saved_events s on s.content_item_id = i.id
    join public.businesses b on b.registration_id = i.registration_id and b.status = 'published'
    cross join lateral (
      select t.locale from public.push_notification_tokens t
      where t.user_id = s.user_id and t.enabled and t.revoked_at is null
      order by t.last_registered_at desc limit 1
    ) device
    where s.reminder_enabled and s.reminded_for is distinct from i.starts_at
      and i.content_type = 'event' and i.status = 'published'
      and i.starts_at > now() and i.starts_at <= now() + interval '24 hours'
    order by i.starts_at, s.user_id, s.content_item_id
    limit 200 for update of s skip locked
  loop
    begin
      if public.send_expo_push_to_user(
        reminder.user_id,
        case when reminder.locale = 'en' then 'Upcoming event' else 'Незабаром подія' end,
        reminder.title,
        jsonb_build_object('type', 'business', 'businessSlug', reminder.slug,
          'businessId', reminder.business_id, 'contentItemId', reminder.content_item_id,
          'url', '/business/' || reminder.slug || '?content=' || reminder.content_item_id),
        'event_reminder', reminder.content_item_id
      ) > 0 then
        update public.saved_events
        set reminded_for = reminder.starts_at
        where user_id = reminder.user_id and content_item_id = reminder.content_item_id;
        total := total + 1;
      end if;
    exception when others then
      raise warning 'Event reminder could not be queued (SQLSTATE %)', sqlstate;
    end;
  end loop;
  return total;
end;
$$;
revoke all on function kolo_private.send_event_reminders() from public, anon, authenticated;

create or replace function public.get_kolo_owner_monthly_summary(target_business_id uuid)
returns table (month_start date, profile_views integer, contact_clicks integer)
language sql stable security definer set search_path = ''
as $$
  with period as (
    select date_trunc('month', now() at time zone 'America/Toronto') as current_month
  )
  select (period.current_month - interval '1 month')::date,
    count(*) filter (where a.event_type = 'business_profile_view')::integer,
    count(*) filter (where a.event_type = 'contact_click')::integer
  from public.businesses b
  cross join period
  left join public.analytics_events a on a.business_id = b.id
    and a.occurred_at >= ((period.current_month - interval '1 month') at time zone 'America/Toronto')
    and a.occurred_at < (period.current_month at time zone 'America/Toronto')
    and a.event_type in ('business_profile_view', 'contact_click')
  where b.id = target_business_id and b.owner_id = (select auth.uid())
    and b.status = 'published' and b.verified_at is not null
  group by period.current_month;
$$;
revoke all on function public.get_kolo_owner_monthly_summary(uuid) from public, anon, authenticated;
grant execute on function public.get_kolo_owner_monthly_summary(uuid) to authenticated;

create or replace function public.get_kolo_retention_summary()
returns table (
  eligible_signups integer, week_two_returns integer,
  requests integer, answered_requests integer, reopened_requests integer
)
language sql stable security definer set search_path = ''
as $$
  with allowed as (select (select auth.uid()) is not null and public.is_admin() as yes),
  cohort as (
    select u.id, u.created_at from allowed, auth.users u
    where allowed.yes and not coalesce(u.is_anonymous, false)
      and u.created_at >= now() - interval '60 days'
      and u.created_at <= now() - interval '14 days'
  ),
  one_return_per_user as (
    select c.id from cohort c
    where exists (
      select 1 from public.analytics_events a
      where a.user_id = c.id and a.occurred_at >= c.created_at + interval '7 days'
        and a.occurred_at < c.created_at + interval '14 days'
        and (a.event_type in ('business_profile_view', 'contact_click')
          or (a.event_type = 'content_view' and a.content_type = 'event'))
    ) or exists (
      select 1 from public.feed_post_comments r
      where r.author_id = c.id and r.created_at >= c.created_at + interval '7 days'
        and r.created_at < c.created_at + interval '14 days'
    )
  ),
  request_stats as (
    select
      count(*)::integer as total,
      count(*) filter (where exists (
        select 1 from public.feed_post_comments r where r.post_id = p.id and r.author_id <> p.author_id
      ))::integer as answered,
      count(*) filter (where exists (
        select 1 from public.feed_activity a where a.post_id = p.id and a.kind = 'reply'
          and a.user_id = p.author_id and a.read_at is not null
      ))::integer as reopened
    from allowed, public.feed_posts p
    where allowed.yes and p.post_kind = 'request' and p.status = 'published'
      and p.created_at >= now() - interval '60 days'
  )
  select (select count(*)::integer from cohort),
    (select count(*)::integer from one_return_per_user), total, answered, reopened
  from allowed, request_stats where allowed.yes;
$$;
revoke all on function public.get_kolo_retention_summary() from public, anon, authenticated;
grant execute on function public.get_kolo_retention_summary() to authenticated;

-- Install the scheduler on Supabase alongside the schema when releasing.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('kolo-event-reminders', '*/15 * * * *',
  'select kolo_private.send_event_reminders();');
