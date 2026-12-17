import { CircleCheck, CircleX, Mail, UsersRound, type LucideIcon } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { RsvpRow } from "../../../lib/rsvp";

/** Totals at a glance: replies, headcount, and how many said yes or no. */
export function RsvpStats({ rsvps }: { rsvps: RsvpRow[] }) {
  const attending = rsvps.filter((rsvp) => rsvp.attending);
  const share = (count: number) => (rsvps.length ? Math.round((count / rsvps.length) * 100) : 0);
  const stats: { label: string; value: number; icon: LucideIcon; percent?: number }[] = [
    { label: "Replies", value: rsvps.length, icon: Mail },
    { label: "Guests coming", value: attending.reduce((sum, rsvp) => sum + rsvp.guests, 0), icon: UsersRound },
    { label: "Attending", value: attending.length, icon: CircleCheck, percent: share(attending.length) },
    { label: "Declined", value: rsvps.length - attending.length, icon: CircleX, percent: share(rsvps.length - attending.length) },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 @3xl/main:grid-cols-4 @3xl/main:gap-4">
      {stats.map(({ label, value, icon: Icon, percent }) => (
        <Card key={label} className="gap-3 py-4">
          <CardHeader className="px-4">
            <div className="flex items-center justify-between gap-2">
              <CardDescription className="font-medium">{label}</CardDescription>
              <Icon className="size-4 shrink-0 text-muted-foreground" />
            </div>
            <CardTitle className="text-3xl font-semibold tabular-nums">{value}</CardTitle>
            {percent !== undefined && (
              <div className="grid gap-1.5 pt-1">
                <Progress value={percent} aria-label={`${label}: ${percent}% of replies`} />
                <p className="text-xs text-muted-foreground">{percent}% of replies</p>
              </div>
            )}
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}
