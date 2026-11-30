-- A user is activated when, after registering, they complete their first
-- discovery action: searching Kolo or opening a business profile.
-- The partial unique index makes the marker idempotent across web and mobile.

alter table public.analytics_events
  drop constraint if exists analytics_events_event_type_check;

alter table public.analytics_events
  add constraint analytics_events_event_type_check
  check (
    event_type in (
      'app_open',
      'business_submit',
      'business_update',
      'business_profile_view',
      'contact_click',
      'content_create',
      'content_delete',
      'content_update',
      'content_view',
      'notification_dismiss',
      'notification_permission_denied',
      'notification_permission_granted',
      'notification_prompt_dismiss',
      'notification_prompt_enable_click',
      'notification_prompt_view',
      'notification_settings_opened',
      'notification_view',
      'page_view',
      'search',
      'search_feedback',
      'search_zero_results',
      'save_business',
      'share',
      'signin',
      'signup',
      'unsave_business',
      'user_activated'
    )
  );

create unique index if not exists analytics_events_user_activated_once_idx
on public.analytics_events (user_id)
where event_type = 'user_activated';

create or replace function public.record_user_activation()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  insert into public.analytics_events (
    event_type,
    platform,
    user_id,
    metadata
  )
  values (
    'user_activated',
    'server',
    new.user_id,
    jsonb_build_object(
      'activationEvent', new.event_type,
      'activationPlatform', new.platform,
      'sourceEventId', new.id
    )
  )
  on conflict (user_id) where event_type = 'user_activated' do nothing;

  return new;
end;
$$;

drop trigger if exists analytics_events_record_user_activation on public.analytics_events;
create trigger analytics_events_record_user_activation
after insert on public.analytics_events
for each row
when (
  new.user_id is not null
  and new.event_type in ('search', 'business_profile_view')
)
execute function public.record_user_activation();

with first_signup as (
  select
    user_id,
    min(occurred_at) as signed_up_at
  from public.analytics_events
  where event_type = 'signup'
    and user_id is not null
  group by user_id
),
first_discovery as (
  select distinct on (event.user_id)
    event.id,
    event.event_type,
    event.occurred_at,
    event.platform,
    event.user_id
  from public.analytics_events event
  join first_signup signup
    on signup.user_id = event.user_id
    and event.occurred_at >= signup.signed_up_at
  where event.event_type in ('search', 'business_profile_view')
    and event.user_id is not null
  order by event.user_id, event.occurred_at asc
)
insert into public.analytics_events (
  event_type,
  platform,
  user_id,
  metadata,
  occurred_at
)
select
  'user_activated',
  'server',
  user_id,
  jsonb_build_object(
    'activationEvent', event_type,
    'activationPlatform', platform,
    'sourceEventId', id,
    'backfilled', true
  ),
  occurred_at
from first_discovery
on conflict (user_id) where event_type = 'user_activated' do nothing;
