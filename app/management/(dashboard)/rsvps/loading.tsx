import { Card, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Shown while the replies load. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="mx-auto grid w-full max-w-6xl gap-6 p-4 md:p-6">
      <div className="grid gap-2">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-5 w-64" />
      </div>
      <div className="grid grid-cols-2 gap-3 @3xl/main:grid-cols-4 @3xl/main:gap-4">
        {[0, 1, 2, 3].map((stat) => (
          <Card key={stat} className="gap-3 py-4">
            <CardHeader className="gap-3 px-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-12" />
            </CardHeader>
          </Card>
        ))}
      </div>
      <div className="flex flex-col gap-3 @4xl/main:flex-row">
        <Skeleton className="h-9 w-full @4xl/main:w-72" />
        <Skeleton className="h-9 flex-1" />
        <Skeleton className="h-9 w-full @4xl/main:w-32" />
      </div>
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  );
}
