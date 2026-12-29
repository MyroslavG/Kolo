-- Public submissions are write-only. Contact data is never stored on a listing.
create schema if not exists kolo_private;
create table public.business_listing_requests (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  kind text not null check (kind in ('claim','edit','remove')),
  email text,
  details text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  outcome text check (outcome in ('handled','dismissed','removed','corrected')),
  check ((resolved_at is null and outcome is null and email is not null and details is not null
          and char_length(email) between 5 and 254
          and email ~ '^[^[:space:]@,;<>?&#]+@[^[:space:]@,;<>?&#]+\.[^[:space:]@,;<>?&#]+$'
          and char_length(details) between 3 and 1200 and details ~ '[^[:space:]]')
      or (resolved_at is not null and outcome is not null and email is null and details is null))
);
create index listing_request_business on public.business_listing_requests(business_id,created_at desc);
create index listing_request_queue on public.business_listing_requests(created_at) where resolved_at is null;
alter table public.business_listing_requests enable row level security;
revoke all on public.business_listing_requests from public, anon, authenticated;
grant insert (business_id, kind, email, details) on public.business_listing_requests to anon, authenticated;
grant select, update (email,details,outcome,resolved_at) on public.business_listing_requests to authenticated;
create policy "Submit a private request for an unclaimed business" on public.business_listing_requests
  for insert to anon, authenticated with check (resolved_at is null and exists (
    select 1 from public.businesses b where b.id=business_id and b.status='published'
    and b.owner_id is null and b.registration_id is null));
create policy "Only admins can read requests" on public.business_listing_requests
  for select to authenticated using ((select public.is_admin()));
create policy "Only admins can resolve requests" on public.business_listing_requests
  for update to authenticated using ((select public.is_admin()) and resolved_at is null)
  with check ((select public.is_admin()) and resolved_at is not null);

-- Keep rate limiting and deduplication out of the public API. The caller
-- cannot use this function to read the inbox or check who has submitted a request.
create or replace function kolo_private.guard_listing_request() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.email := lower(btrim(new.email));
  new.details := btrim(new.details);
  if not exists (select 1 from public.businesses b where b.id=new.business_id
     and b.status='published' and b.owner_id is null and b.registration_id is null for share) then
    raise exception 'Listing is not available';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(new.business_id::text, 18));
  if exists (select 1 from public.business_listing_requests r
     where r.business_id=new.business_id and r.kind=new.kind and r.email=new.email
       and r.details=new.details and r.resolved_at is null and r.created_at > now()-interval '1 day') then
    return null;
  end if;
  if (select count(*) from public.business_listing_requests r where r.business_id=new.business_id
      and r.created_at > now()-interval '10 minutes') >= 15 then
    raise exception 'Too many requests. Try again later.';
  end if;
  return new;
end $$;
revoke all on function kolo_private.guard_listing_request() from public, anon, authenticated;
create trigger guard_listing_request before insert on public.business_listing_requests
  for each row execute function kolo_private.guard_listing_request();

-- Admin review is atomic. Never apply a visitor's free text as a public edit.
-- Claims use the existing email-bound invitation workflow, not this function.
create or replace function public.review_listing_request(
  request_id uuid, decision text, expected_updated_at timestamptz, corrections jsonb
) returns void language plpgsql security invoker set search_path = '' as $$
declare
  req public.business_listing_requests%rowtype;
begin
  if not public.is_admin() then raise exception 'Admin required'; end if;
  select * into strict req from public.business_listing_requests
    where id=request_id and resolved_at is null for update;
  if decision='removed' and req.kind='remove' then
    update public.business_claim_invites set revoked_at=now()
      where business_id=req.business_id and revoked_at is null and used_at is null;
    update public.businesses set status='hidden'
      where id=req.business_id and status='published' and owner_id is null
        and registration_id is null and updated_at=expected_updated_at;
    if not found then raise exception 'Listing changed'; end if;
  elsif decision='corrected' and req.kind='edit' then
    if nullif(btrim(corrections->>'name'),'') is null or nullif(btrim(corrections->>'city'),'') is null
       or nullif(btrim(corrections->>'description'),'') is null
       or nullif(btrim(corrections->>'category_slug'),'') is null
       or coalesce(corrections->>'website','') !~* '^(https?://[^[:space:]]+)?$' then
      raise exception 'Invalid correction';
    end if;
    update public.businesses set name=corrections->>'name', city=corrections->>'city',
      description=corrections->>'description', category_slug=corrections->>'category_slug',
      website=nullif(corrections->>'website',''), phone=nullif(corrections->>'phone',''),
      instagram=nullif(corrections->>'instagram',''), address=coalesce(corrections->>'address',''),
      keywords=nullif(corrections->>'keywords','')
      where id=req.business_id and status='published' and owner_id is null
        and registration_id is null and updated_at=expected_updated_at;
    if not found then raise exception 'Listing changed'; end if;
  elsif decision not in ('handled','dismissed') or decision is null then
    raise exception 'Invalid decision';
  end if;
  update public.business_listing_requests set resolved_at=now(), outcome=decision,
    email=null, details=null where id=request_id;
end $$;
revoke all on function public.review_listing_request(uuid,text,timestamptz,jsonb) from public, anon;
grant execute on function public.review_listing_request(uuid,text,timestamptz,jsonb) to authenticated;
