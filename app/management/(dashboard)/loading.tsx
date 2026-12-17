import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Shown while the content loads. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="mx-auto grid w-full max-w-3xl gap-6 p-4 md:p-6">
      <div className="grid gap-2">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-5 w-full max-w-md" />
      </div>
      {[0, 1].map((card) => (
        <Card key={card} className="gap-6">
          <CardHeader className="border-b px-4 @lg/main:px-6">
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-lg" />
              <div className="grid flex-1 gap-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-56" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-6 px-4 @lg/main:px-6 @2xl/main:grid-cols-2">
            {[0, 1, 2, 3].map((field) => (
              <div key={field} className="grid gap-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
