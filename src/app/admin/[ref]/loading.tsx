import { AdminShell } from "@/components/admin/shell";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <AdminShell>
      <div aria-busy="true" aria-label="Loading request">
        <Skeleton className="h-4 w-28" />
        <div className="mt-5 flex items-center justify-between gap-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-9 w-56" />
        </div>
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
          <div className="space-y-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-48 w-full rounded-md" />
            <Skeleton className="h-48 w-full rounded-md" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-72 w-full rounded-md" />
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
