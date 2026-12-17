"use client";

import { Download, Inbox, MoreHorizontal, Search, SearchX, Trash2, X } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { RsvpRow } from "../../../lib/rsvp";
import { deleteRsvp } from "../../actions";

type Filter = "all" | "yes" | "no";

function formatDate(at: string) {
  return new Date(at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}

function downloadCsv(rsvps: RsvpRow[]) {
  const cell = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
  const lines = [
    ["Name", "Response", "Guests", "Message", "Replied"].map(cell).join(","),
    ...rsvps.map((rsvp) =>
      [rsvp.name, rsvp.attending ? "Attending" : "Declined", rsvp.guests, rsvp.message, formatDate(rsvp.created_at)]
        .map(cell)
        .join(","),
    ),
  ];
  // The byte-order mark makes Excel read names with accents correctly.
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "rsvps.csv";
  link.click();
  URL.revokeObjectURL(link.href);
}

function Response({ attending }: { attending: boolean }) {
  return attending ? (
    <Badge className="border-transparent bg-emerald-100 text-emerald-800">Attending</Badge>
  ) : (
    <Badge variant="secondary">Declined</Badge>
  );
}

/** Who replied, with search, a filter, export, and delete. */
export function RsvpList({ rsvps }: { rsvps: RsvpRow[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [toDelete, setToDelete] = useState<RsvpRow | null>(null);
  const [deleting, startDeleting] = useTransition();

  const counts = useMemo(() => {
    const yes = rsvps.filter((rsvp) => rsvp.attending).length;
    return { all: rsvps.length, yes, no: rsvps.length - yes };
  }, [rsvps]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rsvps.filter(
      (rsvp) =>
        (filter === "all" || rsvp.attending === (filter === "yes")) &&
        (!q || rsvp.name.toLowerCase().includes(q) || rsvp.message.toLowerCase().includes(q)),
    );
  }, [rsvps, query, filter]);

  function confirmDelete() {
    const rsvp = toDelete;
    if (!rsvp) return;
    startDeleting(async () => {
      const result = await deleteRsvp(rsvp.id);
      setToDelete(null);
      if (result.ok) toast.success(`Deleted the reply from ${rsvp.name}`);
      else toast.error("Couldn’t delete that reply", { description: "Please try again." });
    });
  }

  function exportCsv() {
    downloadCsv(shown);
    toast.success(`Exported ${shown.length} ${shown.length === 1 ? "reply" : "replies"}`, {
      description: "Saved as rsvps.csv in your downloads.",
    });
  }

  function actions(rsvp: RsvpRow) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="size-8" aria-label={`Actions for ${rsvp.name}`}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem variant="destructive" onSelect={() => setToDelete(rsvp)}>
            <Trash2 />
            Delete reply
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <div className="grid gap-4">
      {/* Phones: stacked. Mid widths: filter and export, search below. Wide: one row. */}
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={filter} onValueChange={(value) => setFilter(value as Filter)}
          className="w-full @xl/main:w-auto">
          <TabsList className="w-full @xl/main:w-auto">
            <TabsTrigger value="all">All <Count n={counts.all} /></TabsTrigger>
            <TabsTrigger value="yes">Attending <Count n={counts.yes} /></TabsTrigger>
            <TabsTrigger value="no">Declined <Count n={counts.no} /></TabsTrigger>
          </TabsList>
        </Tabs>
        <InputGroup className="@xl/main:order-last @4xl/main:order-none @4xl/main:w-auto @4xl/main:flex-1">
          <InputGroupInput type="search" placeholder="Search names or notes" aria-label="Search"
            value={query} onChange={(e) => setQuery(e.target.value)} />
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          {query && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label="Clear search" onClick={() => setQuery("")}>
                <X />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        <Button variant="outline" onClick={exportCsv} disabled={shown.length === 0}
          className="w-full @xl/main:ml-auto @xl/main:w-auto">
          <Download />
          Export CSV
        </Button>
      </div>

      {shown.length === 0 ? (
        <Card className="py-0">
          {rsvps.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon"><Inbox /></EmptyMedia>
                <EmptyTitle>No replies yet</EmptyTitle>
                <EmptyDescription>They’ll appear here as guests RSVP on the invitation.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon"><SearchX /></EmptyMedia>
                <EmptyTitle>No replies match</EmptyTitle>
                <EmptyDescription>Try another name, or show all replies.</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button variant="outline" onClick={() => { setQuery(""); setFilter("all"); }}>
                  Clear filters
                </Button>
              </EmptyContent>
            </Empty>
          )}
        </Card>
      ) : (
        <>
          {/* Phones and narrow windows: one card per reply. */}
          <ul className="grid gap-3 @3xl/main:hidden">
            {shown.map((rsvp) => (
              <li key={rsvp.id}>
                <Card className="gap-2 py-4">
                  <CardContent className="grid gap-3 px-4">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{rsvp.name}</p>
                        <p className="text-sm text-muted-foreground">{formatDate(rsvp.created_at)}</p>
                      </div>
                      {actions(rsvp)}
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Response attending={rsvp.attending} />
                      {rsvp.attending && (
                        <span className="text-muted-foreground">
                          {rsvp.guests} {rsvp.guests === 1 ? "guest" : "guests"}
                        </span>
                      )}
                    </div>
                    {rsvp.message && (
                      <p className="rounded-md bg-muted px-3 py-2 text-sm whitespace-pre-line">{rsvp.message}</p>
                    )}
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>

          {/* Wider: a table. The note gets its own column only when there's room for it. */}
          <Card className="hidden overflow-hidden py-0 @3xl/main:block">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="pl-4">Name</TableHead>
                  <TableHead>Response</TableHead>
                  <TableHead className="text-right">Guests</TableHead>
                  <TableHead className="hidden @5xl/main:table-cell">Note</TableHead>
                  <TableHead>Replied</TableHead>
                  <TableHead className="w-12"><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((rsvp) => (
                  <TableRow key={rsvp.id}>
                    <TableCell className="py-3 pl-4">
                      <p className="font-medium">{rsvp.name}</p>
                      {rsvp.message && (
                        <p className="max-w-64 truncate text-sm text-muted-foreground @5xl/main:hidden"
                          title={rsvp.message}>
                          {rsvp.message}
                        </p>
                      )}
                    </TableCell>
                    <TableCell><Response attending={rsvp.attending} /></TableCell>
                    <TableCell className="text-right tabular-nums">{rsvp.attending ? rsvp.guests : "–"}</TableCell>
                    <TableCell className="hidden max-w-xs truncate text-muted-foreground @5xl/main:table-cell"
                      title={rsvp.message}>
                      {rsvp.message || "–"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(rsvp.created_at)}</TableCell>
                    <TableCell>{actions(rsvp)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <p className="text-sm text-muted-foreground">
            Showing {shown.length} of {rsvps.length} {rsvps.length === 1 ? "reply" : "replies"}
          </p>
        </>
      )}

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && !deleting && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete the reply from {toDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              It’s removed from the list and the guest count. This can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <Button variant="destructive" disabled={deleting} onClick={confirmDelete}>
              {deleting && <Spinner />}
              {deleting ? "Deleting…" : "Delete reply"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Count({ n }: { n: number }) {
  return <span className="text-muted-foreground tabular-nums">{n}</span>;
}
