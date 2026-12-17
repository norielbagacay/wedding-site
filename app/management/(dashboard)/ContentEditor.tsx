"use client";

import {
  CalendarHeart,
  Camera,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  Gift,
  MailOpen,
  MapPin,
  MessageSquareHeart,
  Plus,
  Shirt,
  Trash2,
  Undo2,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import { useEffect, useId, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Wedding, WeddingEvent } from "../../content";
import { saveWedding } from "../actions";
import { PageHeader } from "./PageHeader";

type Status =
  | { kind: "idle" }
  | { kind: "saved"; at: string }
  | { kind: "problems"; problems: string[] };

const SECTIONS = [
  { id: "day", title: "The day", icon: CalendarHeart },
  { id: "welcome", title: "Welcome", icon: MessageSquareHeart },
  { id: "events", title: "Events", icon: MapPin },
  { id: "attire", title: "Dress code", icon: Shirt },
  { id: "entourage", title: "Entourage", icon: UsersRound },
  { id: "photos", title: "Photos", icon: Camera },
  { id: "gifts", title: "Gifts", icon: Gift },
  { id: "faq", title: "Good to Know", icon: CircleHelp },
  { id: "rsvp", title: "RSVP", icon: MailOpen },
] as const satisfies readonly { id: string; title: string; icon: LucideIcon }[];

/** Questions guests often ask, offered as a start; each still needs an answer. */
const COMMON_QUESTIONS = [
  "Can I bring a plus-one?",
  "Are children welcome?",
  "What time should I arrive?",
  "Is there parking at the venue?",
  "Can I take photos during the ceremony?",
];

type SectionId = (typeof SECTIONS)[number]["id"];

const START = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::\d{2})?(Z|[+-]\d{2}:\d{2})$/;

/** The ceremony start, split into the parts the form edits. */
function splitStart(startsAt: string) {
  const match = START.exec(startsAt);
  return match ? { time: match[2], offset: match[3] } : { time: "15:00", offset: "+08:00" };
}

function displayDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatSavedAt(at: string) {
  return new Date(at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}

/** The section being read, for highlighting its shortcut. */
function useActiveSection() {
  const [active, setActive] = useState<SectionId>(SECTIONS[0].id);
  useEffect(() => {
    // A section counts once its top passes just under the sticky bars.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id as SectionId);
        }
      },
      { rootMargin: "-128px 0px -60% 0px" },
    );
    for (const { id } of SECTIONS) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);
  return [active, setActive] as const;
}

/** Edits everything guests read on the site; saving updates the live site right away. */
export function ContentEditor({ initial, savedAt }: { initial: Wedding; savedAt: string | null }) {
  const [wedding, setWedding] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [status, setStatus] = useState<Status>(
    savedAt ? { kind: "saved", at: savedAt } : { kind: "idle" },
  );
  const [saving, startSaving] = useTransition();
  const [active, setActive] = useActiveSection();
  const dirty = wedding !== saved;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function set<K extends keyof Wedding>(key: K, value: Wedding[K]) {
    setWedding((current) => ({ ...current, [key]: value }));
  }

  function save() {
    startSaving(async () => {
      try {
        const result = await saveWedding(wedding);
        if (result.ok) {
          setSaved(wedding);
          setStatus({ kind: "saved", at: result.savedAt });
          toast.success("Changes saved", { description: "Guests see them on the invitation now." });
        } else {
          setStatus({ kind: "problems", problems: result.problems });
          toast.error("Couldn’t save", {
            description:
              result.problems.length === 1
                ? result.problems[0]
                : `${result.problems.length} things need fixing. They’re listed above the Save button.`,
          });
        }
      } catch {
        toast.error("Couldn’t save", { description: "Check your connection, then try again." });
      }
    });
  }

  function discard() {
    setWedding(saved);
    toast("Changes discarded", { description: "Everything is back to the last save." });
  }

  const start = splitStart(wedding.startsAt);
  const setStart = (iso: string, time: string, offset: string) =>
    set("startsAt", `${iso}T${time}:00${offset}`);

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-3xl px-4 pt-4 md:px-6 md:pt-6">
        <PageHeader href="/management" />
      </div>

      {/* Section shortcuts; scrolls sideways on phones. */}
      <nav aria-label="Sections" className="sticky top-14 z-10 mt-4 border-b bg-background/95 backdrop-blur">
        <ScrollArea className="mx-auto w-full max-w-3xl whitespace-nowrap">
          <ul className="flex w-max gap-1 px-4 py-2 md:px-6">
            {SECTIONS.map(({ id, title, icon: Icon }) => (
              <li key={id}>
                <Button variant={active === id ? "secondary" : "ghost"} size="sm" asChild
                  className={active === id ? "" : "text-muted-foreground"}>
                  <a href={`#${id}`} aria-current={active === id ? "location" : undefined}
                    onClick={() => setActive(id)}>
                    <Icon />
                    {title}
                  </a>
                </Button>
              </li>
            ))}
          </ul>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </nav>

      <div className="mx-auto grid w-full max-w-3xl gap-6 p-4 md:p-6">
        <Section id="day" description="Names, date, and when the countdown ends.">
          <Grid>
            <Text label="First name" value={wedding.couple.first}
              onChange={(first) => set("couple", { ...wedding.couple, first })} />
            <Text label="Second name" value={wedding.couple.second}
              onChange={(second) => set("couple", { ...wedding.couple, second })} />
            <Text label="Wedding date" type="date" value={wedding.date.iso}
              onChange={(iso) => {
                if (!iso) return;
                setWedding((current) => ({
                  ...current,
                  date: { iso, display: displayDate(iso) },
                  startsAt: `${iso}T${start.time}:00${start.offset}`,
                }));
              }} />
            <Text label="Ceremony starts" type="time" value={start.time}
              hint="The countdown runs to this."
              onChange={(time) => time && setStart(wedding.date.iso, time, start.offset)} />
            <Text label="Time zone (UTC offset)" value={start.offset}
              hint="e.g. +08:00 for the Philippines"
              onChange={(offset) => setStart(wedding.date.iso, start.time, offset)} />
            <Text label="Celebration ends" type="time" value={wedding.endTime}
              hint="For the Add to calendar buttons."
              onChange={(endTime) => endTime && set("endTime", endTime)} />
          </Grid>
        </Section>

        <Section id="welcome" description="The greeting at the top of the details.">
          <Text label="Heading" value={wedding.welcome.heading}
            onChange={(heading) => set("welcome", { ...wedding.welcome, heading })} />
          <Text label="Message" multiline value={wedding.welcome.message}
            onChange={(message) => set("welcome", { ...wedding.welcome, message })} />
        </Section>

        <Section id="events" description="The order of the day and where to find each venue.">
          <List<WeddingEvent>
            items={wedding.events}
            onChange={(events) => set("events", events)}
            blank={{ name: "", icon: "rings", time: "", venue: "", address: "", mapUrl: "" }}
            itemLabel={(event) => event.name || "New event"}
            addLabel="Add event"
            render={(event, update) => (
              <Grid>
                <Text label="Name" value={event.name} onChange={(name) => update({ name })} />
                <IconSelect value={event.icon} onChange={(icon) => update({ icon })} />
                <Text label="Time" value={event.time} hint="e.g. 3:00 PM"
                  onChange={(time) => update({ time })} />
                <Text label="Venue" value={event.venue} onChange={(venue) => update({ venue })} />
                <Text label="Address" value={event.address}
                  onChange={(address) => update({ address })} />
                <Text label="Map link" type="url" value={event.mapUrl}
                  hint="The Share link from Google Maps."
                  onChange={(mapUrl) => update({ mapUrl })} />
              </Grid>
            )}
          />
        </Section>

        <Section id="attire" description="Theme, motif colors, and what to wear.">
          <Grid>
            <Text label="Theme" value={wedding.attire.theme}
              onChange={(theme) => set("attire", { ...wedding.attire, theme })} />
            <Text label="Note" value={wedding.attire.note}
              onChange={(note) => set("attire", { ...wedding.attire, note })} />
          </Grid>
          <Subheading>Motif colors</Subheading>
          <List
            items={wedding.attire.palette}
            onChange={(palette) => set("attire", { ...wedding.attire, palette })}
            blank={{ name: "", color: "#e9d4b4" }}
            itemLabel={(swatch) => swatch.name || "New color"}
            addLabel="Add color"
            render={(swatch, update) => (
              <Grid>
                <Text label="Name" value={swatch.name} onChange={(name) => update({ name })} />
                <ColorField value={swatch.color} onChange={(color) => update({ color })} />
              </Grid>
            )}
          />
          <Subheading>Guides</Subheading>
          <List
            items={wedding.attire.guides}
            onChange={(guides) => set("attire", { ...wedding.attire, guides })}
            blank={{ who: "", text: "" }}
            itemLabel={(guide) => guide.who || "New guide"}
            addLabel="Add guide"
            render={(guide, update) => (
              <>
                <Text label="For" value={guide.who} hint="e.g. Gentlemen"
                  onChange={(who) => update({ who })} />
                <Text label="Text" multiline value={guide.text}
                  onChange={(text) => update({ text })} />
              </>
            )}
          />
        </Section>

        <Section id="entourage" description="Each group and the people in it.">
          <List
            items={wedding.entourage}
            onChange={(entourage) => set("entourage", entourage)}
            blank={{ group: "", names: [] }}
            itemLabel={(group) => group.group || "New group"}
            addLabel="Add group"
            render={(group, update) => (
              <>
                <Text label="Group" value={group.group} hint="e.g. Principal Sponsors"
                  onChange={(title) => update({ group: title })} />
                <Lines label="Names" hint="One per line." value={group.names}
                  onChange={(names) => update({ names })} />
              </>
            )}
          />
        </Section>

        <Section id="photos" description="The photo-sharing message, hashtags, and camera QR code.">
          <Text label="Message" multiline value={wedding.photoSharing.message}
            onChange={(message) => set("photoSharing", { ...wedding.photoSharing, message })} />
          <Lines label="Hashtags" hint="One per line." value={wedding.hashtags}
            onChange={(hashtags) => set("hashtags", hashtags)} />
          <Text label="QR code image" value={wedding.photoSharing.qrImage}
            hint="A file in public/ like /photos/snap-qr.svg, or an https:// image link."
            onChange={(qrImage) => set("photoSharing", { ...wedding.photoSharing, qrImage })} />
        </Section>

        <Section id="gifts" description="The gift message and the accounts guests can send to.">
          <Text label="Message" multiline value={wedding.gifts.message}
            onChange={(message) => set("gifts", { ...wedding.gifts, message })} />
          <List
            items={wedding.gifts.methods}
            onChange={(methods) => set("gifts", { ...wedding.gifts, methods })}
            blank={{ name: "", accountName: "", accountNumber: "" }}
            itemLabel={(method) => method.name || "New account"}
            addLabel="Add account"
            render={(method, update) => (
              <Grid>
                <Text label="Name" value={method.name} hint="e.g. GCash"
                  onChange={(name) => update({ name })} />
                <Text label="Account name" value={method.accountName}
                  onChange={(accountName) => update({ accountName })} />
                <Text label="Account number" value={method.accountNumber}
                  onChange={(accountNumber) => update({ accountNumber })} />
                <Text label="QR code image" value={method.qr ?? ""}
                  hint="Optional. /gifts/gcash-qr.png or an https:// link."
                  onChange={(qr) => update({ qr })} />
              </Grid>
            )}
          />
        </Section>

        <Section id="faq" description="Answers to questions guests often ask. Hidden on the site until you add one.">
          {wedding.faqs.length === 0 && (
            <Button variant="secondary" className="justify-self-start"
              onClick={() => set("faqs", COMMON_QUESTIONS.map((question) => ({ question, answer: "" })))}>
              <CircleHelp />
              Start with common questions
            </Button>
          )}
          <List
            items={wedding.faqs}
            onChange={(faqs) => set("faqs", faqs)}
            blank={{ question: "", answer: "" }}
            itemLabel={(faq) => faq.question || "New question"}
            addLabel="Add question"
            render={(faq, update) => (
              <>
                <Text label="Question" value={faq.question}
                  onChange={(question) => update({ question })} />
                <Text label="Answer" multiline value={faq.answer}
                  onChange={(answer) => update({ answer })} />
              </>
            )}
          />
        </Section>

        <Section id="rsvp" description="Replies are listed on the RSVPs page.">
          <Text label="Reply by" value={wedding.rsvp.by} hint="e.g. April 18, 2027"
            onChange={(by) => set("rsvp", { ...wedding.rsvp, by })} />
        </Section>
      </div>

      <div className="sticky bottom-0 z-10 mt-auto border-t bg-background/95 backdrop-blur">
        <div className="mx-auto grid w-full max-w-3xl gap-3 px-4 py-3 md:px-6">
          {status.kind === "problems" && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Fix these, then save again</AlertTitle>
              <AlertDescription>
                <ul className="list-disc pl-5">
                  {status.problems.map((problem) => (
                    <li key={problem}>{problem}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <div aria-live="polite" className="min-w-0 flex-1 text-sm">
              {dirty ? (
                <Badge variant="outline" className="gap-1.5 border-amber-300 bg-amber-50 text-amber-900">
                  <span className="size-1.5 rounded-full bg-amber-500" />
                  Unsaved changes
                </Badge>
              ) : status.kind === "saved" ? (
                <p className="flex items-center gap-1.5 text-muted-foreground">
                  <CircleCheck className="size-4 text-emerald-600" />
                  Saved {formatSavedAt(status.at)}
                </p>
              ) : (
                <p className="text-muted-foreground">Not saved yet</p>
              )}
            </div>
            <div className="flex gap-2">
              {dirty && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" disabled={saving}>
                      <Undo2 />
                      Discard
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Everything you changed since the last save goes back to how it was.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Keep editing</AlertDialogCancel>
                      <AlertDialogAction variant="destructive" onClick={discard}>
                        Discard changes
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
              <Button disabled={saving} onClick={save}>
                {saving && <Spinner />}
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ id, description, children }: { id: SectionId; description: string; children: ReactNode }) {
  const { title, icon: Icon } = SECTIONS.find((section) => section.id === id)!;
  return (
    <Card id={id} className="scroll-mt-32 gap-6">
      <CardHeader className="border-b px-4 @lg/main:px-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
            <Icon className="size-5" />
          </span>
          <div className="grid gap-1">
            <CardTitle className="text-lg">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="grid gap-6 px-4 @lg/main:px-6">{children}</CardContent>
    </Card>
  );
}

function Subheading({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-3 pt-2">
      <Separator />
      <h3 className="font-semibold">{children}</h3>
    </div>
  );
}

/** Two columns once there's room beside the sidebar, one on phones. */
function Grid({ children }: { children: ReactNode }) {
  return <div className="grid gap-6 @2xl/main:grid-cols-2">{children}</div>;
}

function LabeledField({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <Field className="gap-2">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
      {hint && <FieldDescription>{hint}</FieldDescription>}
    </Field>
  );
}

type TextProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "url" | "date" | "time";
  multiline?: boolean;
  hint?: string;
};

function Text({ label, value, onChange, type = "text", multiline, hint }: TextProps) {
  const id = useId();
  return (
    <LabeledField id={id} label={label} hint={hint}>
      {multiline ? (
        <Textarea id={id} rows={4} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </LabeledField>
  );
}

/** A list of short texts edited as lines of a textarea; blank lines are dropped on save. */
function Lines({ label, hint, value, onChange }: { label: string; hint: string; value: string[]; onChange: (value: string[]) => void }) {
  const id = useId();
  return (
    <LabeledField id={id} label={label} hint={hint}>
      <Textarea id={id} rows={Math.max(3, value.length + 1)} value={value.join("\n")}
        onChange={(e) => onChange(e.target.value.split("\n"))} />
    </LabeledField>
  );
}

/** A color picker beside its hex code, so either can be used. */
function ColorField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <LabeledField id={id} label="Color">
      <div className="flex gap-2">
        <input type="color" aria-label="Pick a color" value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-12 shrink-0 cursor-pointer rounded-md border bg-background p-1 shadow-xs" />
        <Input id={id} value={value} spellCheck={false} className="font-mono"
          onChange={(e) => onChange(e.target.value)} />
      </div>
    </LabeledField>
  );
}

const EVENT_ICONS: Record<WeddingEvent["icon"], string> = { rings: "Rings", dinner: "Dinner" };

function IconSelect({ value, onChange }: { value: WeddingEvent["icon"]; onChange: (value: WeddingEvent["icon"]) => void }) {
  const id = useId();
  return (
    <LabeledField id={id} label="Drawing">
      <Select value={value} onValueChange={(icon) => onChange(icon as WeddingEvent["icon"])}>
        <SelectTrigger id={id} className="w-full">
          {/* Given explicitly so the choice shows before the page finishes loading. */}
          <SelectValue>{EVENT_ICONS[value]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {Object.entries(EVENT_ICONS).map(([icon, label]) => (
            <SelectItem key={icon} value={icon}>{label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </LabeledField>
  );
}

/** An icon button with its name shown on hover. */
function IconAction({ label, className, disabled, onClick, children }: {
  label: string;
  className?: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" className={cn("size-8", className)} disabled={disabled}
          onClick={onClick} aria-label={label}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

type ListProps<T> = {
  items: T[];
  onChange: (items: T[]) => void;
  blank: T;
  itemLabel: (item: T) => string;
  addLabel: string;
  render: (item: T, update: (changes: Partial<T>) => void) => ReactNode;
};

/** Items that can be edited, added, removed and reordered. */
function List<T>({ items, onChange, blank, itemLabel, addLabel, render }: ListProps<T>) {
  // Kept after the dialog closes, so its title doesn't change while it fades out.
  const [removing, setRemoving] = useState<{ index: number; label: string } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  function move(from: number, to: number) {
    const next = [...items];
    next.splice(to, 0, next.splice(from, 1)[0]);
    onChange(next);
  }

  return (
    <div className="grid gap-4">
      {items.map((item, i) => (
        <div key={i} className="overflow-hidden rounded-lg border">
          <div className="flex items-center gap-2 border-b bg-muted/50 py-1.5 pr-1.5 pl-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full border bg-background text-xs font-medium tabular-nums">
              {i + 1}
            </span>
            <span className="flex-1 truncate font-medium">{itemLabel(item)}</span>
            <IconAction label="Move up" disabled={i === 0} onClick={() => move(i, i - 1)}>
              <ChevronUp />
            </IconAction>
            <IconAction label="Move down" disabled={i === items.length - 1} onClick={() => move(i, i + 1)}>
              <ChevronDown />
            </IconAction>
            <IconAction label="Remove" className="text-muted-foreground hover:text-destructive"
              onClick={() => {
                setRemoving({ index: i, label: itemLabel(item) });
                setConfirmOpen(true);
              }}>
              <Trash2 />
            </IconAction>
          </div>
          <div className="grid gap-6 p-3 @lg/main:p-4">
            {render(item, (changes) =>
              onChange(items.map((current, j) => (j === i ? { ...current, ...changes } : current))),
            )}
          </div>
        </div>
      ))}
      <Button variant="outline" className="justify-self-start border-dashed"
        onClick={() => onChange([...items, blank])}>
        <Plus />
        {addLabel}
      </Button>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove “{removing?.label}”?</AlertDialogTitle>
            <AlertDialogDescription>
              It’s taken off the site when you save your changes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive"
              onClick={() => removing && onChange(items.filter((_, j) => j !== removing.index))}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
