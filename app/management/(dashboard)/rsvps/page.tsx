import type { RsvpRow } from "../../../lib/rsvp";
import { getAdmin } from "../../admin";
import { PageHeader } from "../PageHeader";
import { RsvpList } from "./RsvpList";
import { RsvpStats } from "./RsvpStats";

export const dynamic = "force-dynamic";

export default async function RsvpsPage() {
  const { supabase, isAdmin } = await getAdmin();
  if (!isAdmin) return null;

  const { data, error } = await supabase
    .from("rsvps")
    .select("id, name, attending, guests, message, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Couldn't load the RSVPs: ${error.message}`);
  const rsvps: RsvpRow[] = data;

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 p-4 md:p-6">
      <PageHeader href="/management/rsvps" />
      <RsvpStats rsvps={rsvps} />
      <RsvpList rsvps={rsvps} />
    </div>
  );
}
