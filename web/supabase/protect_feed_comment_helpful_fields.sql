-- A recommendation badge and points award must always be confirmed by the
-- request author through mark_feed_comment_helpful(), never via a direct row update.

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
