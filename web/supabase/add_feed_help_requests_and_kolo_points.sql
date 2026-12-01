-- Looking-for-help posts award reputation points only after the requester
-- confirms that one community recommendation was helpful.

alter table public.feed_posts
  add column if not exists post_kind text;

update public.feed_posts
set post_kind = 'post'
where post_kind is null;

alter table public.feed_posts
  alter column post_kind set default 'post',
  alter column post_kind set not null;

alter table public.feed_posts
  drop constraint if exists feed_posts_post_kind_check;

alter table public.feed_posts
  add constraint feed_posts_post_kind_check
  check (post_kind in ('post', 'request'));

create index if not exists feed_posts_kind_status_created_idx
on public.feed_posts (post_kind, status, created_at desc);

alter table public.feed_post_comments
  add column if not exists helpful_at timestamptz,
  add column if not exists helpful_by uuid references auth.users(id) on delete set null;

create unique index if not exists feed_post_comments_one_helpful_per_post_idx
on public.feed_post_comments (post_id)
where helpful_at is not null;

create table if not exists public.kolo_points_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_comment_id uuid unique references public.feed_post_comments(id) on delete set null,
  request_post_id uuid references public.feed_posts(id) on delete set null,
  points integer not null check (points = 10),
  reason text not null check (reason = 'helpful_recommendation'),
  created_at timestamptz not null default now()
);

create index if not exists kolo_points_ledger_user_created_idx
on public.kolo_points_ledger (user_id, created_at desc);

drop function if exists public.create_feed_post(text, uuid);

create function public.create_feed_post(
  body text,
  target_business_id uuid default null,
  post_kind text default 'post'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  normalized_body text := trim(coalesce(body, ''));
  normalized_post_kind text := lower(trim(coalesce(post_kind, 'post')));
  public_business_id uuid := null;
  post_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication is required to create a feed post'
      using errcode = '28000';
  end if;

  if char_length(normalized_body) < 1 or char_length(normalized_body) > 2000 then
    raise exception 'Feed post must be between 1 and 2000 characters'
      using errcode = '22001';
  end if;

  if normalized_post_kind not in ('post', 'request') then
    raise exception 'Feed post type must be post or request'
      using errcode = '22023';
  end if;

  if normalized_post_kind = 'request' and target_business_id is not null then
    raise exception 'Looking-for-help posts must be published from a personal profile'
      using errcode = '22023';
  end if;

  if target_business_id is not null then
    select businesses.id
    into public_business_id
    from public.businesses
    where businesses.status = 'published'
      and businesses.owner_id = current_user_id
      and (
        businesses.id = target_business_id
        or businesses.registration_id = target_business_id
      )
    limit 1;

    if public_business_id is null then
      raise exception 'You can only post as a published business you own'
        using errcode = '42501';
    end if;
  end if;

  insert into public.feed_posts (
    author_id,
    body,
    business_id,
    post_kind
  )
  values (
    current_user_id,
    normalized_body,
    public_business_id,
    normalized_post_kind
  )
  returning id into post_id;

  return post_id;
end;
$$;

revoke all on function public.create_feed_post(text, uuid, text) from public;
revoke execute on function public.create_feed_post(text, uuid, text) from anon;
grant execute on function public.create_feed_post(text, uuid, text) to authenticated;

create or replace function public.mark_feed_comment_helpful(
  target_comment_id uuid
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  request_post_id uuid;
  recommendation_author_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication is required to mark a recommendation helpful'
      using errcode = '28000';
  end if;

  select comments.post_id, comments.author_id
  into request_post_id, recommendation_author_id
  from public.feed_post_comments as comments
  join public.feed_posts as posts
    on posts.id = comments.post_id
  where comments.id = target_comment_id
    and posts.author_id = current_user_id
    and posts.status = 'published'
    and posts.post_kind = 'request'
  limit 1;

  if not found then
    raise exception 'Only the author of a published help request can mark a recommendation helpful'
      using errcode = '42501';
  end if;

  if recommendation_author_id = current_user_id then
    raise exception 'You cannot award points to your own recommendation'
      using errcode = '42501';
  end if;

  update public.feed_post_comments
  set helpful_at = now(),
      helpful_by = current_user_id
  where id = target_comment_id
    and post_id = request_post_id
    and helpful_at is null;

  if not found then
    raise exception 'This recommendation has already been marked helpful'
      using errcode = '23505';
  end if;

  insert into public.kolo_points_ledger (
    user_id,
    source_comment_id,
    request_post_id,
    points,
    reason
  )
  values (
    recommendation_author_id,
    target_comment_id,
    request_post_id,
    10,
    'helpful_recommendation'
  );

  return 10;
exception
  when unique_violation then
    raise exception 'One recommendation has already been marked helpful for this request'
      using errcode = '23505';
end;
$$;

revoke all on function public.mark_feed_comment_helpful(uuid) from public;
revoke execute on function public.mark_feed_comment_helpful(uuid) from anon;
grant execute on function public.mark_feed_comment_helpful(uuid) to authenticated;

create or replace function public.protect_feed_comment_helpful_fields()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  request_author_id uuid;
begin
  if new.helpful_at is distinct from old.helpful_at
    or new.helpful_by is distinct from old.helpful_by then
    select author_id
    into request_author_id
    from public.feed_posts
    where id = new.post_id
      and post_kind = 'request';

    if request_author_id is null
      or auth.uid() is distinct from request_author_id
      or new.helpful_by is distinct from request_author_id then
      raise exception 'Helpful recommendation status can only be confirmed by the request author'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.protect_feed_comment_helpful_fields() from public;

drop trigger if exists feed_post_comments_protect_helpful_fields on public.feed_post_comments;
create trigger feed_post_comments_protect_helpful_fields
before update on public.feed_post_comments
for each row execute function public.protect_feed_comment_helpful_fields();

alter table public.kolo_points_ledger enable row level security;

drop policy if exists "Users can view their Kolo points" on public.kolo_points_ledger;
create policy "Users can view their Kolo points"
on public.kolo_points_ledger for select
to authenticated
using (user_id = (select auth.uid()) or public.is_admin());
