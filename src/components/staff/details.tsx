"use client";

import { useState } from "react";
import { AllergyBadge } from "@/components/allergy-badge";
import { Nothing } from "@/components/app-shell";
import { STATUS } from "@/components/booking-status";
import { Line } from "@/components/customer/screen";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { usePanels } from "@/components/panels";
import { act } from "@/lib/demo/act";
import { saveNotes } from "@/lib/demo/catalog";
import { getCustomer, getLounge, getService, getStaff, peso } from "@/lib/demo/rules";
import { matches } from "@/lib/search";
import { useDemo } from "@/lib/demo/store";
import { clock, dateLabel, WEEKDAYS } from "@/lib/demo/time";

export function StaffDetails({ view }: { view: "Clients" | "Alerts" | "Profile" }) {
  const { state: s } = useDemo();
  const [open, setOpen] = useState("");
  const [query, setQuery] = useState("");
  const me = getStaff(s, s.staffId);
  const visits = s.bookings.filter((b) => b.status !== "cancelled" && b.lines.some((l) => l.staffId === me.id));
  const clients = s.customers.filter((c) => visits.some((b) => b.customerId === c.id));
  const alerts = visits.flatMap((b) => {
    if (b.day < s.day || ["completed", "no_show"].includes(b.status)) return [];
    const c = getCustomer(s, b.customerId);
    const warnings = [
      { bad: true, text: c.allergy && `Allergy: ${c.allergy}` },
      { bad: false, text: b.status === "pending_fee" && `${peso(b.fee)} fee unpaid` },
      { bad: false, text: b.status === "pending_review" && "Waiting for health check" },
    ].filter((w) => w.text);
    if (!warnings.length) return [];
    return b.lines.filter((l) => l.staffId === me.id && !l.done).map((line) => ({ b, c, line, warnings }));
  }).sort((x, y) => x.b.day.localeCompare(y.b.day) || x.line.start - y.line.start);

  /** Their next visit with this person, or else the last one. */
  const seen = (id: string) => {
    const lines = visits.filter((b) => b.customerId === id && b.status !== "no_show").flatMap((b) => b.lines.filter((l) => l.staffId === me.id).map((line) => ({ b, line }))).sort((x, y) => x.b.day.localeCompare(y.b.day) || x.line.start - y.line.start);
    const next = lines.find(({ b }) => b.day >= s.day && b.status !== "completed");
    const one = next ?? lines.at(-1);
    if (!one) return null;
    const day = one.b.day === s.day ? "today" : dateLabel(one.b.day);
    return { next: !!next, at: `${one.b.day} ${String(one.line.start).padStart(4, "0")}`, text: `${next ? "Next" : "Last"}: ${day}${next ? `, ${clock(one.line.start)}` : ""}, ${getService(s, one.line.serviceId).name}` };
  };

  const client = s.customers.find((c) => c.id === open);
  // Whoever comes next is at the top, then the most recent
  const found = clients
    .filter((c) => matches(c.name, query))
    .map((c) => ({ c, visit: seen(c.id) }))
    .sort((x, y) => Number(!x.visit?.next) - Number(!y.visit?.next) || (x.visit?.next ? 1 : -1) * (x.visit?.at ?? "").localeCompare(y.visit?.at ?? ""));

  return (
    <main className="space-y-3">
      <h1 className="display px-2 pt-2 pb-3">{view}</h1>
      {view === "Profile" && (
        <div className="flex flex-col gap-3 rounded-3xl bg-card p-5">
          <div className="border-b pb-4"><h2 className="title">{me.name}</h2><p className="text-muted-foreground">{me.role}, {getLounge(s, me.loungeId).name}</p></div>
          <Line label="Shift">{clock(me.starts)} to {clock(me.ends)}</Line>
          <Line label="Break">{clock(me.breakStarts)} to {clock(me.breakEnds)}</Line>
          {Object.entries(me.otherShifts).map(([d, x]) => <Line key={d} label={WEEKDAYS[Number(d)]} detail={`Break ${clock(x.breakStarts)} to ${clock(x.breakEnds)}`}>{clock(x.starts)} to {clock(x.ends)}</Line>)}
          <Line label="Days off">{me.daysOff.map((d) => WEEKDAYS[d]).join(", ") || "None"}</Line>
          {me.datesOff.length > 0 && <Line label="Other days off"><span className="block max-w-56">{me.datesOff.map((d) => dateLabel(d)).join(", ")}</span></Line>}
          {me.lastDay && <Line label="Last day">{dateLabel(me.lastDay)}</Line>}
        </div>
      )}
      {view === "Clients" && (clients.length ? <>
        {clients.length > 6 && <TextField compact label="Search clients" placeholder="Search clients" type="search" autoComplete="off" value={query} onChange={setQuery} />}
        {!found.length && <Nothing>No client found</Nothing>}
        {found.length > 0 && <ul className="rounded-3xl bg-card px-5 py-2">{found.map(({ c, visit }) => (
        <li key={c.id} className="row p-0"><button type="button" onClick={() => setOpen(c.id)} className="flex w-full cursor-pointer flex-col items-start gap-2 rounded-xl px-3 py-3.5 text-left wrap-anywhere hover:bg-muted">
          <span className="min-w-0"><span className="block font-medium">{c.name}</span><span className="block text-sm">{visit?.text}</span>{c.notes && <span className="block text-sm text-muted-foreground">{c.notes}</span>}</span>
          {c.allergy && <AllergyBadge allergy={c.allergy} />}
        </button></li>
      ))}</ul>}</> : <Nothing>No clients yet</Nothing>)}
      {view === "Alerts" && (alerts.length ? <ul className="rounded-3xl bg-card px-5 py-2">{alerts.map(({ b, c, line, warnings }) => (
        <li key={line.id} className="row p-0"><button type="button" onClick={() => setOpen(c.id)} className="flex w-full cursor-pointer flex-col gap-2 rounded-xl px-3 py-3.5 text-left wrap-anywhere hover:bg-muted">
          <Line label={<span className="font-medium">{c.name}</span>} detail={getService(s, line.serviceId).name}><span className="text-sm text-muted-foreground">{dateLabel(b.day)}, {clock(line.start)}</span></Line>
          <span className="flex flex-wrap gap-1.5">{warnings.map((w) => w.bad ? <AllergyBadge key="allergy" allergy={c.allergy} /> : <Badge key={String(w.text)} variant="warn">{w.text}</Badge>)}</span>
        </button></li>
      ))}</ul> : <Nothing>No alerts</Nothing>)}
      <Dialog open={!!client} onOpenChange={(v) => !v && setOpen("")}>
        {client && <DialogContent><Client id={client.id} staffId={me.id} onClose={() => setOpen("")} /></DialogContent>}
      </Dialog>
    </main>
  );
}

/** What a staff member needs before the client sits down, and what they did last time. Contact details and points stay with reception. */
export function Client({ id, staffId, onClose }: { id: string; staffId: string; onClose: () => void }) {
  const { show } = usePanels();
  const { state: s } = useDemo();
  const c = getCustomer(s, id);
  const [draft, setDraft] = useState<{ notes: string; allergy: string } | null>(null);
  const visits = s.bookings
    .filter((b) => b.customerId === id && b.status !== "cancelled")
    .flatMap((b) => b.lines.filter((l) => l.staffId === staffId).map((line) => ({ b, line })))
    .sort((x, y) => y.b.day.localeCompare(x.b.day) || y.line.start - x.line.start);
  return (
    <>
      <DialogHeader>
        <DialogTitle>{c.name}</DialogTitle>
        <DialogDescription>{visits.length} {visits.length === 1 ? "visit" : "visits"} with you</DialogDescription>
      </DialogHeader>
      {draft ? (
        <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (act((st) => saveNotes(st, id, draft), "Saved").ok) setDraft(null); }}>
          <TextField label="Allergy" value={draft.allergy} onChange={(allergy) => setDraft({ ...draft, allergy })} />
          <Field><FieldLabel htmlFor="client-notes">Notes</FieldLabel><Textarea id="client-notes" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} /></Field>
          <div className="flex gap-2"><Button type="submit">Save</Button><Button type="button" variant="ghost" onClick={() => setDraft(null)}>Back</Button></div>
        </form>
      ) : (
        <div className="flex flex-col items-start gap-3">
          {c.allergy && <AllergyBadge allergy={c.allergy} />}
          {c.notes && <p className="wrap-anywhere">{c.notes}</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setDraft({ notes: c.notes, allergy: c.allergy })}>{c.notes || c.allergy ? "Edit notes" : "Add a note"}</Button>
            <Button variant="outline" onClick={() => { onClose(); show({ kind: "booking", own: true, customerId: id }); }}>Book a visit</Button>
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3 border-t pt-5">
        {visits.slice(0, 8).map(({ b, line }) => (
          <Line key={line.id} label={getService(s, line.serviceId).name} detail={b.status === "completed" ? undefined : STATUS[b.status].label}><span className="text-muted-foreground">{dateLabel(b.day)}, {clock(line.start)}</span></Line>
        ))}
      </div>
    </>
  );
}
