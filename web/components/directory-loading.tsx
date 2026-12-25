import { LoadingMessage } from "@/components/navigation-feedback";
import { Skeleton } from "@/components/ui/skeleton";

export function DirectoryLoading({ profile = false }: { profile?: boolean }) {
  return (
    <div className="container pb-12 pt-4 sm:pt-6">
      <div className="mb-5 grid gap-3">
        {profile ? <Skeleton className="mb-2 h-5 w-48 rounded-full motion-reduce:animate-none" /> : null}
        <div className={profile
          ? "rounded-[1.75rem] bg-[#f1ebf6] p-5 sm:p-8 dark:bg-[#33243f]"
          : "rounded-[1.75rem] bg-[#211529] p-5 text-white sm:p-8"}>
          <LoadingMessage destination={profile ? "business" : "search"} />
          <Skeleton className="mt-5 h-4 w-2/3 max-w-xl rounded-full bg-current/10 motion-reduce:animate-none" />
          <Skeleton className="mt-3 h-4 w-2/5 max-w-sm rounded-full bg-current/10 motion-reduce:animate-none" />
        </div>
      </div>
      <div aria-hidden className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_30%]">
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          {Array.from({ length: profile ? 2 : 4 }, (_, index) => (
            <div key={index} className="rounded-3xl border border-foreground/10 bg-card p-5">
              <Skeleton className="size-12 rounded-2xl motion-reduce:animate-none" />
              <Skeleton className="mt-5 h-7 w-3/4 rounded-full motion-reduce:animate-none" />
              <Skeleton className="mt-4 h-4 w-full rounded-full motion-reduce:animate-none" />
              <Skeleton className="mt-3 h-4 w-2/3 rounded-full motion-reduce:animate-none" />
            </div>
          ))}
        </div>
        <Skeleton className="hidden h-80 rounded-3xl motion-reduce:animate-none lg:block" />
      </div>
    </div>
  );
}
