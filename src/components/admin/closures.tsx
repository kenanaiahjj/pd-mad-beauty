"use client";

import { useState } from "react";
import { Choices } from "@/components/fluid/choices";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldTitle } from "@/components/ui/field";
import { act } from "@/lib/demo/act";
import { addClosure, getLounge, getStaff, needsMoving, removeClosure, saveClosure } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { dateLabel } from "@/lib/demo/time";
import type { State } from "@/lib/demo/types";

const blank = { from: "", to: "", reason: "" };

/** Visits this closure would newly leave without a time. */
function hits(s: State, now: number, loungeIds: string[], from: string, to: string, old: string) {
  const shut = (id: string) => loungeIds.includes(id);
  const lounges = s.lounges.map((l) => (shut(l.id) ? { ...l, closures: [...l.closures.filter((c) => c.id !== old), { id: "new", from, to, reason: "" }] } : l));
  return needsMoving({ ...s, lounges }, now).filter((b) => (shut(b.loungeId) || b.lines.some((l) => shut(getStaff(s, l.staffId).loungeId))) && b.day >= from && b.day <= to).length;
}

export function Closures() {
  const { state: s, now } = useDemo();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [at, setAt] = useState<string[]>([]);
  /** The closure being changed, or "" for a new one. */
  const [id, setId] = useState("");
  const list = s.lounges.flatMap((l) => l.closures.filter((c) => c.to >= s.day).map((c) => ({ l, c }))).sort((a, b) => a.c.from.localeCompare(b.c.from));
  const to = form.to || form.from;
  const affected = form.from && to >= form.from ? hits(s, now, at, form.from, to, id) : 0;
  return (
    <Card className="mb-3">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div><CardTitle>Holidays and closures</CardTitle><CardDescription>Customers see the reason</CardDescription></div>
        <Button variant="outline" onClick={() => { setId(""); setForm(blank); setAt(s.lounges.map((l) => l.id)); setOpen(true); }}>Add</Button>
      </CardHeader>
      <CardContent className="flex flex-col">
        {!list.length && <p className="text-muted-foreground">None coming up</p>}
        {list.map(({ l, c }) => (
          <div key={`${l.id}${c.id}`} className="row flex flex-wrap items-center gap-3">
            <span className="min-w-0 grow">
              <span className="block font-medium">{dateLabel(c.from)}{c.to !== c.from && ` to ${dateLabel(c.to)}`}</span>
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground"><span className="size-2 shrink-0 rounded-full" style={{ background: l.color }} />{l.name}, {c.reason}</span>
            </span>
            <Button variant="ghost" aria-label={`Edit ${c.reason} at ${l.name}`} onClick={() => { setId(c.id); setForm({ from: c.from, to: c.to, reason: c.reason }); setAt([l.id]); setOpen(true); }}>Edit</Button>
            <Button
              variant="ghost"
              aria-label={`Remove ${c.reason} at ${l.name}`}
              onClick={() => act((st) => removeClosure(st, l.id, c.id), `${l.name} is open again on those days`, (st) => { const lounge = getLounge(st, l.id); lounge.closures = [...lounge.closures, c].sort((x, y) => x.from.localeCompare(y.from)); })}
            >
              Remove
            </Button>
          </div>
        ))}
      </CardContent>
      <Dialog disablePointerDismissal open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>{id ? "Edit closed days" : "Add closed days"}</DialogTitle><DialogDescription>{id ? getLounge(s, at[0]).name : "Nobody can book on these days"}</DialogDescription></DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); if (act((st) => (id ? saveClosure(st, at[0], id, { ...form, to }) : addClosure(st, at, { ...form, to })), id ? "Saved" : "Closed days added").ok) setOpen(false); }}>
            <FieldGroup>
              {!id && <Field><FieldTitle>Lounges</FieldTitle><Choices multiple label="Lounges" value={at} onChange={setAt} options={s.lounges.map((l) => ({ value: l.id, label: l.name }))} /></Field>}
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3">
                <TextField label="First day" type="date" required min={id && form.from < s.day ? form.from : s.day} value={form.from} onChange={(from) => setForm({ ...form, from })} />
                <TextField label="Last day" type="date" min={form.from || s.day} value={to} onChange={(v) => setForm({ ...form, to: v })} />
              </div>
              <TextField label="Reason" required placeholder="Christmas Day" hint="Customers see this." value={form.reason} onChange={(reason) => setForm({ ...form, reason })} />
              {affected > 0 && <p role="status" className="rounded-2xl bg-warn px-4 py-3 text-warn-foreground">{affected} booked {affected === 1 ? "visit falls" : "visits fall"} on these days. Listed here after you save, to move or cancel.</p>}
              <Button size="cta" type="submit" disabled={!at.length || !form.from || !form.reason.trim()}>{id ? "Save" : "Close these days"}</Button>
            </FieldGroup>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
