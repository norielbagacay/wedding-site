import { coupleNamesOf, type Wedding } from "../content.ts";

const HOUR = 60 * 60 * 1000;

/** When the celebration starts and ends. An end time before the start means after midnight. */
export function weddingTimes(wedding: Wedding) {
  const start = new Date(wedding.startsAt);
  const offset = /(Z|[+-]\d{2}:\d{2})$/.exec(wedding.startsAt)?.[1] ?? "Z";
  let end = new Date(`${wedding.date.iso}T${wedding.endTime}:00${offset}`);
  if (Number.isNaN(end.getTime())) end = new Date(start.getTime() + 6 * HOUR);
  else if (end <= start) end = new Date(end.getTime() + 24 * HOUR);
  return { start, end };
}

/** What a calendar shows: title, where, and the day's events with a link back. */
export function calendarEvent(wedding: Wedding) {
  const [first] = wedding.events;
  const schedule = wedding.events.map(
    (event) => `${event.name}: ${event.time} at ${event.venue}, ${event.address}`,
  );
  return {
    ...weddingTimes(wedding),
    title: `${coupleNamesOf(wedding)}’s Wedding`,
    location: first ? `${first.venue}, ${first.address}` : "",
    details: [...schedule, "", `Details and RSVP: ${wedding.siteUrl}`].join("\n"),
  };
}

/** e.g. 20270518T070000Z, the UTC form both Google Calendar and .ics files take. */
function utc(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Opens Google Calendar with the wedding filled in, ready to save. */
export function googleCalendarUrl(wedding: Wedding) {
  const event = calendarEvent(wedding);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${utc(event.start)}/${utc(event.end)}`,
    details: event.details,
    location: event.location,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** Text in an .ics value: backslashes, commas, semicolons and line breaks are escaped. */
function escape(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** .ics lines may be at most 75 bytes; longer ones continue on lines that start with a space. */
function fold(line: string) {
  const parts: string[] = [];
  let current = "";
  for (const char of line) {
    // Leave room for multi-byte characters such as accents and emoji.
    if (new TextEncoder().encode(current + char).length > 74) {
      parts.push(current);
      current = " ";
    }
    current += char;
  }
  parts.push(current);
  return parts.join("\r\n");
}

/** A calendar file for Apple Calendar, Outlook, and others, with a reminder the day before. */
export function icsFile(wedding: Wedding, now = new Date()) {
  const event = calendarEvent(wedding);
  const host = new URL(wedding.siteUrl).host;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${host}//Wedding invitation//EN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:wedding-${wedding.date.iso}@${host}`,
    `DTSTAMP:${utc(now)}`,
    `DTSTART:${utc(event.start)}`,
    `DTEND:${utc(event.end)}`,
    `SUMMARY:${escape(event.title)}`,
    `LOCATION:${escape(event.location)}`,
    `DESCRIPTION:${escape(event.details)}`,
    `URL:${wedding.siteUrl}`,
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escape(`Tomorrow: ${event.title}`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
