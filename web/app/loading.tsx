import { LoadingMessage } from "@/components/navigation-feedback";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="container py-8">
      <LoadingMessage destination="page" />
      <Skeleton className="mt-5 h-40 w-full rounded-3xl motion-reduce:animate-none" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-56 w-full rounded-3xl motion-reduce:animate-none" />
        ))}
      </div>
    </div>
  );
}

