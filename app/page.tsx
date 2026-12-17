import { Details } from "./components/Details";
import { MusicBox } from "./components/MusicBox";
import { coupleNamesOf, monthOf, type Wedding } from "./content";
import { calendarEvent } from "./lib/calendar";
import { getWedding } from "./lib/supabase";

/** The wedding as a schema.org Event, so search engines know its date, time and venues. */
function eventJsonLd(wedding: Wedding) {
  const { start, end, title, details } = calendarEvent(wedding);
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: title,
    description: details,
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: wedding.events.map((event) => ({
      "@type": "Place",
      name: event.venue,
      address: event.address,
    })),
    image: [new URL("/music-box.jpg", wedding.siteUrl).href],
    organizer: [wedding.couple.first, wedding.couple.second].map((name) => ({ "@type": "Person", name })),
    url: wedding.siteUrl,
  };
}

export default async function Home() {
  const wedding = await getWedding();
  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(eventJsonLd(wedding)).replace(/</g, "\\u003c") }}
      />
      <MusicBox names={coupleNamesOf(wedding)} heroMonth={monthOf(wedding)}>
        <Details wedding={wedding} />
      </MusicBox>
    </main>
  );
}
