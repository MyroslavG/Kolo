create table public.business_reviews (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (body ~ '[^[:space:]]' and char_length(body) <= 2000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  unique (business_id, author_id)
);
create index business_reviews_profile on public.business_reviews (business_id, created_at desc) where status = 'approved';
create index business_reviews_queue on public.business_reviews (created_at) where status = 'pending';
create index business_reviews_author on public.business_reviews (author_id);
alter table public.business_reviews enable row level security;
revoke all on public.business_reviews from public, anon, authenticated;
grant select (id,business_id,rating,body,status,created_at) on public.business_reviews to anon;
grant select, delete, insert (business_id,rating,body), update (status) on public.business_reviews to authenticated;

create policy "Read published reviews" on public.business_reviews for select to anon, authenticated
using (status = 'approved' and exists (select 1 from public.businesses b where b.id = business_id and b.status = 'published'));
create policy "Read own reviews or moderate" on public.business_reviews for select to authenticated
using (author_id = (select auth.uid()) or (select public.is_admin()));
create policy "Submit pending review" on public.business_reviews for insert to authenticated
with check (author_id = (select auth.uid()) and status = 'pending' and
  exists (select 1 from public.businesses b where b.id = business_id and b.status = 'published'));
create policy "Moderate pending reviews" on public.business_reviews for update to authenticated
using (status = 'pending' and (select public.is_admin()))
with check (status in ('approved','rejected') and (select public.is_admin()));
create policy "Withdraw own review" on public.business_reviews for delete to authenticated
using (author_id = (select auth.uid()));
