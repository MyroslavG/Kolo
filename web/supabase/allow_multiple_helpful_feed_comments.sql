-- A help-request author may thank every useful community response. Each
-- individual comment remains eligible only once through the unique
-- kolo_points_ledger.source_comment_id constraint and the RPC guard.

drop index if exists public.feed_post_comments_one_helpful_per_post_idx;
