import type { ReactNode } from "react";
import { NAV } from "./nav";

/** The page's title and what it's for, from nav.ts, with room for actions on the right. */
export function PageHeader({ href, children }: { href: string; children?: ReactNode }) {
  const page = NAV.find((item) => item.href === href);
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{page?.title}</h1>
        <p className="text-muted-foreground">{page?.description}</p>
      </div>
      {children}
    </div>
  );
}
