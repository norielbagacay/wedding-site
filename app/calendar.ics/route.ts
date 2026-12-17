import { icsFile } from "../lib/calendar";
import { getWedding } from "../lib/supabase";

/** The "Apple / Outlook" button: opens the wedding in the guest's calendar app. */
export async function GET() {
  const wedding = await getWedding();
  return new Response(icsFile(wedding), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="wedding-${wedding.date.iso}.ics"`,
    },
  });
}
