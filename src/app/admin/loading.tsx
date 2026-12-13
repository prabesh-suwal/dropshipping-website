import { AdminShell } from "@/components/admin/shell";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <AdminShell>
      <div aria-busy="true" aria-label="Loading requests">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="mt-3 h-8 w-64" />
        <div className="mt-8 overflow-hidden rounded-md border border-hairline bg-surface shadow-card">
          <Skeleton className="h-11 w-full rounded-none" />
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="flex items-center gap-6 border-t border-hairline/70 px-4 py-4">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
