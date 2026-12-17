import assert from "node:assert/strict";
import { test } from "node:test";
import { wedding } from "../app/content.ts";
import { googleCalendarUrl, icsFile, weddingTimes } from "../app/lib/calendar.ts";

test("the celebration runs from the ceremony to the end time, in the venue's time zone", () => {
  const { start, end } = weddingTimes({ ...wedding, startsAt: "2027-05-18T15:00:00+08:00", endTime: "22:00" });
  assert.equal(start.toISOString(), "2027-05-18T07:00:00.000Z");
  assert.equal(end.toISOString(), "2027-05-18T14:00:00.000Z");
});

test("an end time before the start means after midnight", () => {
  const { end } = weddingTimes({ ...wedding, startsAt: "2027-05-18T15:00:00+08:00", endTime: "01:00" });
  assert.equal(end.toISOString(), "2027-05-18T17:00:00.000Z");
});

test("Google Calendar gets the title and UTC times", () => {
  const url = new URL(googleCalendarUrl(wedding));
  assert.equal(url.hostname, "calendar.google.com");
  assert.equal(url.searchParams.get("text"), "Genesis & Rosher’s Wedding");
  assert.equal(url.searchParams.get("dates"), "20270518T070000Z/20270518T140000Z");
});

test("the .ics file is valid: CRLF lines of at most 75 bytes, special characters escaped", () => {
  const venue = "Café; Hall, North\\Wing";
  const ics = icsFile(
    { ...wedding, events: [{ ...wedding.events[0], venue, address: "A".repeat(200) }] },
    new Date("2026-01-01T00:00:00Z"),
  );
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n"));
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
  for (const line of ics.split("\r\n")) {
    assert.ok(new TextEncoder().encode(line).length <= 75, `too long: ${line}`);
  }
  const unfolded = ics.replace(/\r\n /g, "");
  assert.match(unfolded, /DTSTART:20270518T070000Z/);
  assert.match(unfolded, /LOCATION:Café\\; Hall\\, North\\\\Wing\\, A{200}/);
});
