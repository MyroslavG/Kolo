-- Preserve the first source, campaign, partner and city associated with each
-- registered user. Client-provided attribution is analytics-only and is never
-- used for authorization.

create table if not exists public.user_acquisition_attribution (
  user_id uuid primary key references auth.users(id) on delete cascade,
  source text not null default 'direct',
  medium text,
  campaign text,
  content text,
  term text,
  partner text,
  city text,
  landing_path text,
  referrer_domain text,
  platform text not null check (platform in ('mobile', 'server', 'web')),
  captured_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists user_acquisition_attribution_source_campaign_idx
on public.user_acquisition_attribution (source, campaign, captured_at desc);

grant select, insert, update on public.user_acquisition_attribution to authenticated;

alter table public.user_acquisition_attribution enable row level security;

drop policy if exists "Users and admins can view user acquisition attribution" on public.user_acquisition_attribution;
create policy "Users and admins can view user acquisition attribution"
on public.user_acquisition_attribution for select
to authenticated
using ((select auth.uid()) = user_id or public.is_admin());

drop policy if exists "Users can create their own acquisition attribution" on public.user_acquisition_attribution;
create policy "Users can create their own acquisition attribution"
on public.user_acquisition_attribution for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own acquisition attribution" on public.user_acquisition_attribution;
create policy "Users can update their own acquisition attribution"
on public.user_acquisition_attribution for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop trigger if exists user_acquisition_attribution_set_updated_at on public.user_acquisition_attribution;
create trigger user_acquisition_attribution_set_updated_at
before update on public.user_acquisition_attribution
for each row execute function public.set_updated_at();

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
    jsonb_strip_nulls(jsonb_build_object(
      'activationEvent', new.event_type,
      'activationPlatform', new.platform,
      'sourceEventId', new.id,
      'acquisitionCampaign', new.metadata -> 'acquisitionCampaign',
      'acquisitionCity', coalesce(
        new.metadata -> 'acquisitionCity',
        to_jsonb(nullif(new.city, ''))
      ),
      'acquisitionContent', new.metadata -> 'acquisitionContent',
      'acquisitionMedium', new.metadata -> 'acquisitionMedium',
      'acquisitionPartner', new.metadata -> 'acquisitionPartner',
      'acquisitionReferrerDomain', new.metadata -> 'acquisitionReferrerDomain',
      'acquisitionSource', new.metadata -> 'acquisitionSource',
      'acquisitionTerm', new.metadata -> 'acquisitionTerm'
    ))
  )
  on conflict (user_id) where event_type = 'user_activated' do nothing;

  return new;
end;
$$;
