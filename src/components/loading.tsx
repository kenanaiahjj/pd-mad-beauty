import { Skeleton } from "@/components/ui/skeleton";

export function Loading() {
  return (
    <div className="flex min-h-dvh flex-col gap-4 px-6 pt-20" role="status">
      <span className="sr-only">Loading</span>
      <Skeleton className="h-10 w-2/3 rounded-full" />
      <Skeleton className="h-52 rounded-[32px]" />
      <Skeleton className="h-24 rounded-[32px]" />
    </div>
  );
}
