import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <>
      <SiteHeader />
      <main
        className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 sm:py-16"
        aria-busy="true"
        aria-label="Loading your request"
      >
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-4 h-10 w-72 max-w-full sm:h-12" />
        <Skeleton className="mt-5 h-5 w-full max-w-xl" />
        <Skeleton className="mt-2 h-5 w-2/3 max-w-md" />
        <Skeleton className="mt-9 h-24 w-80 max-w-full rounded-md" />

        <div className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
          <div className="space-y-4">
            <Skeleton className="h-3 w-36" />
            <Skeleton className="h-52 w-full rounded-md" />
            <Skeleton className="h-40 w-full rounded-md" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-64 w-full rounded-md" />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
