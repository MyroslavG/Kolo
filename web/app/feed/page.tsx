import { RollingCount } from "@/components/ui/motion";
import type { Metadata } from "next";
import { NavigationLink as Link } from "@/components/navigation-feedback";
import { CommunityDialog } from "@/components/community-dialog";
import {
  Heart,
  Plus,
  MessageCircle,
  Pencil,
  SendHorizontal,
  Sparkles,
  Store,
  Trash2,
  UserRound,
} from "lucide-react";

import { signInWithGoogle } from "@/app/auth/actions";
import {
  createFeedComment,
  createFeedPost,
  deleteFeedComment,
  deleteFeedPost,
  markFeedCommentHelpful,
  toggleFeedPostLike,
  updateFeedComment,
  updateFeedPost,
} from "@/app/feed/actions";
import { BusinessLogo } from "@/components/business-logo";
import { DialogClose } from "@/components/ui/dialog";
import { FeedPostOptions } from "@/components/feed-post-options";
import { FeedPostBody } from "@/components/feed-post-body";
import { FeedThreadRead } from "@/components/feed-thread-read";
import { RoboBroCampaignCard } from "@/components/robobro-campaign-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { getFeedPosts, getOwnedFeedBusinesses, type FeedPost } from "@/lib/feed";
import { copy, type Locale } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/locale";
import { getCurrentUser } from "@/lib/supabase/auth";
import { cn } from "@/lib/utils";
import { getFeedThreadHref, getRecommendationDraft, isRetentionId } from "../../../shared/retention";

export const metadata: Metadata = {
  title: "Feed",
  description: "Community updates from Kolo users and businesses.",
};

const heroButton = "h-12 rounded-full bg-gradient-to-b from-[#ffe384] to-[#ffd54d] px-5 font-extrabold text-[#211529] shadow-sm hover:text-[#211529] hover:brightness-105";

const text = {
  uk: {
    title: "Стрічка",
    intro: "Запитуйте поради, діліться новинами й рекомендуйте своїх у Канаді.",
    composerTitle: "Новий допис",
    composerPlaceholder: "Що хочете розповісти або запитати?",
    postAs: "Опублікувати як",
    postAsMe: "Мій профіль",
    postType: "Тип допису",
    postTypePost: "Оновлення",
    postTypeRequest: "Потрібна рекомендація",
    requestHint: "Запит буде опубліковано від вашого імені. Позначте відповідь як корисну, і її автор отримає 10 Kolo Points.",
    requestBadge: "Потрібна рекомендація",
    helpfulRecommendation: "Корисна рекомендація",
    markHelpful: "Позначити корисною",
    helpfulAward: "+10 Kolo Points",
    publish: "Опублікувати",
    signInTitle: "Увійдіть, щоб поставити запитання чи поділитися новинами.",
    signIn: "Увійти через Google",
    emptyTitle: "Поки немає дописів спільноти",
    emptyText: "Тут з’являться новини й запити спільноти.",
    like: "Лайк",
    liked: "Вподобано",
    comments: "Коментарі",
    commentPlaceholder: "Напишіть відповідь…",
    comment: "Коментувати",
    business: "Бізнес",
    user: "Користувач",
    errorPost: "Не вдалося опублікувати повідомлення.",
    errorComment: "Не вдалося додати коментар.",
    edit: "Редагувати",
    delete: "Видалити",
    save: "Зберегти",
    cancel: "Скасувати",
  },
  en: {
    title: "Feed",
    intro: "Ask for recommendations and share news with Ukrainians across Canada.",
    composerTitle: "New post",
    composerPlaceholder: "What would you like to share or ask?",
    postAs: "Post as",
    postAsMe: "My profile",
    postType: "Post type",
    postTypePost: "Update",
    postTypeRequest: "Looking for help",
    requestHint: "Requests use your personal profile. Mark a reply as helpful to give its author 10 Kolo Points.",
    requestBadge: "Looking for help",
    helpfulRecommendation: "Helpful recommendation",
    markHelpful: "Mark helpful",
    helpfulAward: "+10 Kolo Points",
    publish: "Publish",
    signInTitle: "Sign in to ask for advice or share an update.",
    signIn: "Sign in with Google",
    emptyTitle: "No community posts yet",
    emptyText: "Community news and requests will appear here.",
    like: "Like",
    liked: "Liked",
    comments: "Comments",
    commentPlaceholder: "Write a reply…",
    comment: "Comment",
    business: "Business",
    user: "User",
    errorPost: "Could not publish the post.",
    errorComment: "Could not add the comment.",
    edit: "Edit",
    delete: "Delete",
    save: "Save",
    cancel: "Cancel",
  },
} satisfies Record<Locale, Record<string, string>>;

type FeedPageProps = {
  searchParams?: Promise<{
    error?: string;
    post?: string;
    ask?: string;
    q?: string;
    city?: string;
  }>;
};

export default async function FeedPage({ searchParams }: FeedPageProps) {
  const locale = await getRequestLocale();
  const labels = text[locale];
  const common = copy[locale].common;
  const user = await getCurrentUser();
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const threadId = isRetentionId(resolvedSearchParams.post) ? resolvedSearchParams.post : undefined;
  const fromSearch = !threadId && resolvedSearchParams.ask === "1";
  const query = typeof resolvedSearchParams.q === "string" ? resolvedSearchParams.q.slice(0, 120) : "";
  const city = typeof resolvedSearchParams.city === "string" ? resolvedSearchParams.city.slice(0, 120) : "";
  const requestDraft = fromSearch ? getRecommendationDraft(query, city, locale) : undefined;
  const signInPath = fromSearch
    ? "/feed?" + new URLSearchParams({ ask: "1", q: query, city })
    : threadId ? getFeedThreadHref(threadId) : "/feed";
  const [posts, ownedBusinesses] = await Promise.all([
    getFeedPosts(threadId),
    user && !threadId ? getOwnedFeedBusinesses(user.id) : Promise.resolve([]),
  ]);

  return (
    <section className={cn("container pb-12 pt-4 sm:pt-6", threadId && "max-w-4xl")}>
      <div className="mb-5 flex flex-col gap-5 rounded-[1.75rem] bg-[#211529] p-5 text-white sm:p-7 md:flex-row md:items-center md:justify-between lg:p-9">
        <div>
          <h1 className="text-4xl font-extrabold tracking-[-0.045em] sm:text-5xl">
            {threadId ? (locale === "uk" ? "Обговорення" : "Discussion") : labels.title}
          </h1>
          <p className="mt-2 max-w-xl text-sm font-medium leading-6 text-white/75 sm:text-base">
            {user ? labels.intro : labels.signInTitle}
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-3 lg:shrink-0">
          {threadId ? (
            <Link className="rounded-full bg-white/10 px-4 py-3 text-sm font-bold hover:bg-white/20" href="/feed">
              {locale === "uk" ? "До стрічки" : "Back to feed"}
            </Link>
          ) : null}
          {user && !threadId ? (
            <CommunityDialog
              action={createFeedPost}
              defaultOpen={fromSearch && !resolvedSearchParams.error}
              key={requestDraft ?? "post"}
              title={labels.composerTitle}
              trigger={
                <Button className={heroButton}>
                  <Plus aria-hidden /> {labels.composerTitle}
                </Button>
              }
            >
              <Textarea
                aria-label={labels.composerPlaceholder}
                className="min-h-36 rounded-2xl bg-muted/40 p-4 text-base"
                defaultValue={requestDraft}
                maxLength={2000}
                name="body"
                placeholder={labels.composerPlaceholder}
                required
              />
              <FeedPostOptions
                businesses={ownedBusinesses.map(({ id, name }) => ({ id, name }))}
                request={fromSearch}
                postType={labels.postType}
                postTypePost={labels.postTypePost}
                postTypeRequest={labels.postTypeRequest}
                postAs={labels.postAs}
                postAsMe={labels.postAsMe}
                requestHint={labels.requestHint}
              />
              <Button type="submit" variant="brand" className="h-12 w-full rounded-full">
                <SendHorizontal aria-hidden />
                {labels.publish}
              </Button>
            </CommunityDialog>
          ) : !user ? (
            <form action={signInWithGoogle}>
              <input type="hidden" name="next" value={signInPath} />
              <Button className={heroButton} type="submit">{labels.signIn}</Button>
            </form>
          ) : null}
        </div>
      </div>

      {resolvedSearchParams.error ? (
        <Card role="alert" className="mb-4 rounded-2xl border-destructive/35 bg-destructive/10">
          <CardContent className="p-4 text-sm font-bold text-destructive">
            {resolvedSearchParams.error === "comment"
              ? labels.errorComment
              : labels.errorPost}
          </CardContent>
        </Card>
      ) : null}

      {threadId && user && posts[0] ? (
        <FeedThreadRead postId={threadId} commentIds={posts[0].comments.map((comment) => comment.id)} />
      ) : null}

      <div className={cn("grid grid-cols-1 items-start gap-5", !threadId && "lg:grid-cols-[minmax(0,1fr)_21rem]")}>
        {!threadId ? (
          <aside className="min-w-0 lg:col-start-2 lg:row-start-1">
            <RoboBroCampaignCard locale={locale} placement="feed" />
          </aside>
        ) : null}
        <div className="min-w-0">
          {posts.length ? (
            <div className="grid min-w-0 grid-cols-1 gap-4">
              {posts.map((post) => (
                <FeedPostCard
                  canInteract={Boolean(user)}
                  key={post.id}
                  labels={labels}
                  locale={locale}
                  post={post}
                  isThread={Boolean(threadId)}
                  userId={user?.id ?? null}
                />
              ))}
            </div>
          ) : (
            <Card className="rounded-[1.5rem] border-foreground/10 bg-card">
              <CardContent className="grid gap-3 p-8 text-center">
                <MessageCircle className="mx-auto size-12 rounded-full bg-[#ffd54d] p-3 text-[#211529]" />
                <h2 className="text-2xl font-extrabold tracking-tight">{threadId
                  ? (locale === "uk" ? "Допис недоступний" : "This post is unavailable")
                  : labels.emptyTitle}</h2>
                {!threadId ? <p className="text-sm text-muted-foreground">{labels.emptyText}</p> : null}
                <Button asChild className="mx-auto mt-2 rounded-full" variant="outline">
                  <Link href="/search">{common.search}</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </section>
  );
}

function FeedPostCard({
  canInteract,
  isThread,
  labels,
  locale,
  post,
  userId,
}: {
  canInteract: boolean;
  isThread: boolean;
  labels: Record<string, string>;
  locale: Locale;
  post: FeedPost;
  userId: string | null;
}) {
  const authorName =
    post.business?.name ||
    post.author?.author_name ||
    post.author?.author_id.slice(0, 8) ||
    labels.user;
  const avatarUrl = post.business?.logo_url || post.author?.author_avatar_url;
  const isOwnPost = canInteract && post.author_id === userId;
  const isHelpRequest = post.post_kind === "request";

  return (
    <Card className="min-w-0 overflow-hidden rounded-[1.5rem] border-foreground/10 bg-card shadow-sm">
      <CardContent className="grid min-w-0 grid-cols-1 gap-4 p-4 sm:p-6">
        <div className="flex min-w-0 items-start gap-3">
          {avatarUrl ? (
            <BusinessLogo
              className="h-12 w-12 rounded-full bg-white"
              logoUrl={avatarUrl}
              name={authorName}
            />
          ) : (
            <div className="grid size-12 shrink-0 place-items-center rounded-full bg-[#f1ebf6] text-[#563963] dark:bg-[#33243f] dark:text-[#ffd54d]">
              {post.business_id ? (
                <Store className="h-5 w-5" />
              ) : (
                <UserRound className="h-5 w-5" />
              )}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {post.business?.slug ? (
                <Link
                  className="text-lg font-extrabold tracking-tight [overflow-wrap:anywhere] hover:underline"
                  loadingName={post.business.name}
                  href={`/business/${post.business.slug}`}
                >
                  {authorName}
                </Link>
              ) : (
                <span className="text-lg font-extrabold tracking-tight [overflow-wrap:anywhere]">{authorName}</span>
              )}
              <Badge className="rounded-full border-none bg-muted text-muted-foreground" variant="outline">
                {post.business_id ? labels.business : labels.user}
              </Badge>
            </div>
            <p className="mt-1 text-xs font-semibold text-muted-foreground">
              {formatFeedDate(post.created_at, locale)}
            </p>
          </div>
        </div>

        {isHelpRequest ? (
          <Badge className="max-w-full w-fit rounded-full border-none bg-[#ffd54d] px-3 py-1.5 text-[#211529]" variant="accent">
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            {labels.requestBadge}
          </Badge>
        ) : null}

        <FeedPostBody body={post.body} locale={locale} />

        {isOwnPost ? (
          <FeedOwnerActions item={post} locale={locale} labels={labels} />
        ) : null}

        <div className="flex flex-wrap items-center gap-2 border-t border-foreground/10 pt-4">
          {canInteract ? (
            <form action={toggleFeedPostLike}>
              <input type="hidden" name="postId" value={post.id} />
              <input
                type="hidden"
                name="intent"
                value={post.likedByCurrentUser ? "unlike" : "like"}
              />
              <Button
                aria-pressed={post.likedByCurrentUser}
                className="rounded-full"
                type="submit"
                variant={post.likedByCurrentUser ? "brand" : "outline"}
                size="sm"
              >
                <Heart
                  className="h-4 w-4"
                  fill={post.likedByCurrentUser ? "currentColor" : "none"}
                />
                {post.likedByCurrentUser ? labels.liked : labels.like} · <RollingCount value={post.likeCount} />
              </Button>
            </form>
          ) : (
            <CommunityDialog
              title={locale === "uk" ? "Сподобався допис?" : "Like this post?"}
              description={locale === "uk"
                ? "Увійдіть, щоб вподобати допис і залишити коментар."
                : "Sign in to like this post and leave a comment."}
              trigger={
                <Button className="rounded-full" variant="outline" size="sm">
                  <Heart aria-hidden /> {labels.like} · <RollingCount value={post.likeCount} />
                </Button>
              }
            >
              <form action={signInWithGoogle}>
                <input type="hidden" name="next" value={getFeedThreadHref(post.id)} />
                <Button className="h-12 w-full rounded-full" variant="brand" type="submit">
                  {labels.signIn}
                </Button>
              </form>
            </CommunityDialog>
          )}
          <Button variant="outline" className="rounded-full" size="sm" asChild>
            <Link href={getFeedThreadHref(post.id)}>
              <MessageCircle className="h-4 w-4" />
              {labels.comments} · <RollingCount value={post.commentCount} />
            </Link>
          </Button>
        </div>

        {post.comments.length ? (
          <div className="grid min-w-0 grid-cols-1 gap-3">
            {post.comments.map((comment) => {
              const canMarkHelpful =
                canInteract &&
                isOwnPost &&
                isHelpRequest &&
                comment.author_id !== userId &&
                !comment.helpful_at;

              return (
                <div
                  className="min-w-0 scroll-mt-24 rounded-2xl bg-muted/55 p-4 text-sm [overflow-wrap:anywhere]"
                  key={comment.id}
                  id={`comment-${comment.id}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">
                      {comment.author?.author_name || labels.user}
                    </span>
                    <span className="text-xs font-semibold text-muted-foreground">
                      {formatFeedDate(comment.created_at, locale)}
                    </span>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap leading-6 text-foreground/85">
                    {comment.body}
                  </p>
                  {comment.helpful_at ? (
                    <Badge className="mt-3 max-w-full whitespace-normal rounded-xl border-0 bg-[#d8f3dc] px-3 py-1.5 leading-5 text-[#16412b]" variant="green">
                      <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                      {labels.helpfulRecommendation} · {labels.helpfulAward}
                    </Badge>
                  ) : null}
                  {canMarkHelpful ? (
                    <form action={markFeedCommentHelpful} className="mt-3">
                      <input type="hidden" name="commentId" value={comment.id} />
                      {isThread ? <input type="hidden" name="returnToPost" value={post.id} /> : null}
                      <Button size="sm" type="submit" variant="secondary">
                        <Sparkles className="h-4 w-4" />
                        {labels.markHelpful}
                      </Button>
                    </form>
                  ) : null}
                  {canInteract && comment.author_id === userId ? (
                    <div className="mt-3">
                      <FeedOwnerActions
                        isComment
                        item={comment}
                        locale={locale}
                        labels={labels}
                        returnToPost={isThread ? post.id : undefined}
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}

        {canInteract ? (
          <CommunityDialog
            action={createFeedComment}
            description={authorName}
            title={labels.comment}
            trigger={
              <Button variant="ghost" className="h-11 w-full min-w-0 justify-start rounded-full bg-muted/60 px-4 text-muted-foreground">
                <SendHorizontal aria-hidden /> <span className="truncate">{labels.commentPlaceholder}</span>
              </Button>
            }
          >
            <input type="hidden" name="postId" value={post.id} />
            {isThread ? <input type="hidden" name="returnToPost" value={post.id} /> : null}
            <Textarea
              className="rounded-2xl p-4 text-base"
              aria-label={labels.commentPlaceholder}
              maxLength={1000}
              name="body"
              placeholder={labels.commentPlaceholder}
              required
            />
            <Button type="submit" variant="brand" className="h-11 rounded-full">
              {labels.comment}
            </Button>
          </CommunityDialog>
        ) : null}
      </CardContent>
    </Card>
  );
}

function FeedOwnerActions({
  item,
  locale,
  labels,
  isComment = false,
  returnToPost,
}: {
  item: Pick<FeedPost, "id" | "body">;
  locale: Locale;
  labels: Record<string, string>;
  isComment?: boolean;
  returnToPost?: string;
}) {
  const uk = locale === "uk";
  const editTitle = isComment
    ? (uk ? "Редагувати коментар" : "Edit comment")
    : (uk ? "Редагувати допис" : "Edit post");
  const deleteTitle = isComment
    ? (uk ? "Видалити коментар?" : "Delete this comment?")
    : (uk ? "Видалити допис?" : "Delete this post?");
  const fields = (
    <>
      <input type="hidden" name={isComment ? "commentId" : "postId"} value={item.id} />
      {returnToPost ? <input type="hidden" name="returnToPost" value={returnToPost} /> : null}
    </>
  );

  return (
    <div className="flex flex-wrap items-start gap-2">
      <CommunityDialog
        action={isComment ? updateFeedComment : updateFeedPost}
        title={editTitle}
        trigger={<Button className="rounded-full" variant="outline" size="sm"><Pencil aria-hidden />{labels.edit}</Button>}
      >
        {fields}
        <Textarea
          aria-label={labels.edit}
          className="rounded-2xl p-4 text-base"
          defaultValue={item.body}
          maxLength={isComment ? 1000 : 2000}
          name="body"
          required
        />
        <Button className="h-11 rounded-full" variant="brand" type="submit">{labels.save}</Button>
      </CommunityDialog>
      <CommunityDialog
        action={isComment ? deleteFeedComment : deleteFeedPost}
        title={deleteTitle}
        description={locale === "uk" ? "Цю дію неможливо скасувати." : "This action cannot be undone."}
        trigger={<Button className="rounded-full" size="sm" variant="ghost"><Trash2 aria-hidden />{labels.delete}</Button>}
      >
        {fields}
        <p className="line-clamp-4 whitespace-pre-wrap rounded-2xl bg-muted p-4 text-sm [overflow-wrap:anywhere]">{item.body}</p>
        <div className="flex flex-wrap justify-end gap-2">
          <DialogClose asChild><Button className="rounded-full" variant="outline" type="button">{labels.cancel}</Button></DialogClose>
          <Button className="rounded-full" variant="destructive" type="submit">{labels.delete}</Button>
        </div>
      </CommunityDialog>
    </div>
  );
}

function formatFeedDate(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "uk" ? "uk-CA" : "en-CA", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
