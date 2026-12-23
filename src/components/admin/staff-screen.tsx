"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { Nothing, PageTitle, Toolbar } from "@/components/app-shell";
import { DataTable } from "@/components/data-table";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldTitle } from "@/components/ui/field";
import { Choices } from "@/components/fluid/choices";
import { Switch } from "@/components/fluid/switch";
import { NeedsMoving } from "@/components/needs-moving";
import { act } from "@/lib/demo/act";
import { getLounge, hasLeft, needsMoving, saveStaff } from "@/lib/demo/rules";
import { getKind, isOffered, kindName, removeStaff, staffInUse } from "@/lib/demo/catalog";
import { matches } from "@/lib/search";
import { useDemo } from "@/lib/demo/store";
import { clock, dateLabel, fromInput, toInput, WEEKDAYS } from "@/lib/demo/time";
import type { Kind, Staff } from "@/lib/demo/types";
import { OtherDays } from "./other-days";

/** With more people than this, the page gets a search, and each lounge shows PAGE at a time. */
const MANY = 12;
const PAGE = 10;

export function StaffScreen() {
  const { state: s, now } = useDemo();
  const [edit, setEdit] = useState<Staff | null>(null);
  const [off, setOff] = useState("");
  const [query, setQuery] = useState("");
  const [lounge, setLounge] = useState("");
  const open = (x: Staff | null) => { setOff(""); setEdit(x); };
  const time = (key: "starts" | "ends" | "breakStarts" | "breakEnds", label: string) => edit && <TextField label={label} type="time" step="300" required value={toInput(edit[key])} onChange={(v) => v && setEdit({ ...edit, [key]: fromInput(v) })} />;
  // What the schedule would look like if this were saved
  const next = edit?.id ? { ...s, staff: s.staff.map((x) => (x.id === edit.id ? edit : x)) } : s;
  const affected = edit?.id ? needsMoving(next, now).filter((b) => b.lines.some((l) => l.staffId === edit.id)).length : 0;
  const was = s.staff.find((x) => x.id === edit?.id);
  const moving = !!was && was.loungeId !== edit?.loungeId;
  /** Services left with nobody to do them. */
  const orphans = moving ? s.services.filter((x) => isOffered(s, x) && !isOffered(next, x)) : [];
  const hasAccess = edit?.lastDay && s.accounts.some((a) => a.staffId === edit.id && a.status !== "off");
  const daysOff = (x: Staff) => [...x.daysOff.map((d) => WEEKDAYS[d]), ...x.datesOff.filter((d) => d >= s.day).map((d) => dateLabel(d))].join(", ") || "None";
  const shift = (x: Staff) => <>{clock(x.starts)} to {clock(x.ends)}{Object.entries(x.otherShifts).map(([d, o]) => <span key={d} className="block text-sm text-muted-foreground">{WEEKDAYS[Number(d)]} {clock(o.starts)} to {clock(o.ends)}</span>)}</>;
  const groups = s.lounges
    .filter((l) => !lounge || l.id === lounge)
    .map((l) => ({ l, people: s.staff.filter((x) => x.loungeId === l.id && matches(`${x.name} ${x.role} ${x.kinds.map((k) => kindName(s, k)).join(" ")}`, query)).sort((a, b) => Number(hasLeft(a, s.day)) - Number(hasLeft(b, s.day))) }))
    // A search only shows the lounges it found someone in
    .filter((g) => !query.trim() || g.people.length);
  return (
    <>
      <PageTitle title="Staff" accent="schedules" />
      <NeedsMoving />
      {s.staff.length > MANY && (
        <Toolbar>
          <TextField compact label="Search staff" placeholder="Search" type="search" autoComplete="off" value={query} onChange={setQuery} />
          <SelectField compact label="Lounge" value={lounge} onChange={setLounge} options={[{ value: "", label: "All lounges" }, ...s.lounges.map((l) => ({ value: l.id, label: l.name }))]} />
        </Toolbar>
      )}
      <div className="grid gap-3">
        {groups.map(({ l, people }) => (
          <Card key={l.id} className="gap-3">
            <CardHeader className="flex items-center justify-between"><CardTitle>{l.name}</CardTitle><Button variant="outline" aria-label={`Add staff at ${l.name}`} onClick={() => open({ id: "", loungeId: l.id, name: "", role: "Technician", kinds: [], starts: l.opens, ends: l.closes, breakStarts: 720, breakEnds: 780, daysOff: l.closedDays.length ? l.closedDays : [0], datesOff: [], otherShifts: {} })}>Add</Button></CardHeader>
            <CardContent>
              <DataTable
                page={PAGE}
                empty="No staff yet."
                head={[{ label: "Name", width: "w-[18%]" }, { label: "Role", width: "w-[11%]" }, { label: "Does", width: "w-[14%]" }, { label: "Shift", width: "w-[20%]" }, { label: "Break", width: "w-[19%]" }, { label: "Days off", width: "w-[10%]" }, { label: "" }]}
                rows={people.map((x) => ({ key: x.id, open: () => open(x), cells: [x.lastDay ? <span key="n">{x.name}<span className="block text-sm text-muted-foreground">{hasLeft(x, s.day) ? "Left" : "Last day"} {dateLabel(x.lastDay)}</span></span> : x.name, x.role, x.kinds.map((k) => kindName(s, k)).join(", "), shift(x), `${clock(x.breakStarts)} to ${clock(x.breakEnds)}`, daysOff(x), <Button key="b" variant="ghost" aria-label={`Edit ${x.name}`} onClick={() => open(x)}>Edit</Button>] }))}
              />
            </CardContent>
          </Card>
        ))}
        {!groups.length && <Nothing>No staff match.</Nothing>}
      </div>
      <Dialog disablePointerDismissal open={!!edit} onOpenChange={(v) => !v && open(null)}>
        {edit && (
          <DialogContent className="max-h-[90dvh] overflow-y-auto">
            <DialogHeader><DialogTitle>{was ? was.name : "New staff member"}</DialogTitle><DialogDescription>{getLounge(s, (was ?? edit).loungeId).name}</DialogDescription></DialogHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                // A day that was picked but not added still counts
                const datesOff = off && !edit.datesOff.includes(off) ? [...edit.datesOff, off].sort() : edit.datesOff;
                const done = act((st) => saveStaff(st, { ...edit, datesOff }), moving ? `${edit.name.trim()} moved to ${getLounge(s, edit.loungeId).name}` : "Saved", moving ? (st) => saveStaff(st, was) : undefined);
                if (done.ok) open(null);
              }}
            >
              <FieldGroup>
                <div className="flex gap-3">
                  <TextField label="Name" required value={edit.name} onChange={(name) => setEdit({ ...edit, name })} />
                  <SelectField label="Role" value={edit.role} onChange={(role) => setEdit({ ...edit, role: role as Staff["role"] })} options={["Stylist", "Technician", "Nurse", "Doctor"].map((v) => ({ value: v, label: v }))} />
                </div>
                {was && s.lounges.length > 1 && <SelectField label="Lounge" value={edit.loungeId} onChange={(loungeId) => setEdit({ ...edit, loungeId })} options={s.lounges.map((l) => ({ value: l.id, label: l.name }))} />}
                {moving && <p role="status" className="-mt-2 text-sm text-muted-foreground">Moves as soon as you save. Check their shift and what they do.</p>}
                <Field><FieldTitle>Services</FieldTitle><Choices multiple label="Services" value={edit.kinds} onChange={(v) => setEdit({ ...edit, kinds: v as Kind[] })} options={[...new Set([...s.kinds.map((k) => k.id), ...edit.kinds])].map((k) => ({ value: k, label: getKind(s, k).name }))} /></Field>
                <div className="flex gap-3">{time("starts", "Shift starts")}{time("ends", "Shift ends")}</div>
                <div className="flex gap-3">{time("breakStarts", "Break starts")}{time("breakEnds", "Break ends")}</div>
                <Field><FieldTitle>Weekly days off</FieldTitle><Choices week multiple label="Weekly days off" value={edit.daysOff.map(String)} onChange={(v) => setEdit({ ...edit, daysOff: v.map(Number) })} options={WEEKDAYS.map((d, i) => ({ value: String(i), label: d }))} /></Field>
                <OtherDays label="Different shift on" off={edit.daysOff} usual={edit} value={edit.otherShifts} fields={[["starts", "Shift starts"], ["ends", "Shift ends"], ["breakStarts", "Break starts"], ["breakEnds", "Break ends"]]} onChange={(otherShifts) => setEdit({ ...edit, otherShifts })} />
                <div className="flex items-end gap-2"><TextField label="Other day off" type="date" min={s.day} value={off} onChange={setOff} /><Button type="button" variant="outline" className="h-12" disabled={!off || edit.datesOff.includes(off)} onClick={() => { setEdit({ ...edit, datesOff: [...edit.datesOff, off].sort() }); setOff(""); }}>Add</Button></div>
                {edit.datesOff.length > 0 && <div className="flex flex-wrap gap-2">{edit.datesOff.map((d) => <Button key={d} type="button" variant="secondary" aria-label={`Remove ${dateLabel(d)}`} onClick={() => setEdit({ ...edit, datesOff: edit.datesOff.filter((x) => x !== d) })}>{dateLabel(d)}<X data-icon="inline-end" /></Button>)}</div>}
                {edit.id && (
                  <div className="flex flex-col gap-3 border-t pt-5">
                    <Switch className="flex-row-reverse justify-between px-0" label="Leaving the lounge" checked={!!edit.lastDay} onToggle={() => setEdit({ ...edit, lastDay: edit.lastDay ? undefined : s.day })} />
                    {edit.lastDay && <TextField label="Last working day" type="date" required value={edit.lastDay} onChange={(lastDay) => lastDay && setEdit({ ...edit, lastDay })} hint="Not bookable after this day" />}
                    {hasAccess && <p className="text-sm text-muted-foreground">They can still sign in until a group admin turns off their access</p>}
                  </div>
                )}
                {orphans.length > 0 && <p role="status" className="rounded-2xl bg-warn px-4 py-3 text-warn-foreground">Nobody else at {getLounge(s, was!.loungeId).name} does {[...new Set(orphans.map((x) => kindName(s, x.kind).toLowerCase()))].join(" or ")}. Customers won’t see {orphans.length === 1 ? "1 service" : `${orphans.length} services`} there.</p>}
                {affected > 0 && <p role="status" className="rounded-2xl bg-warn px-4 py-3 text-warn-foreground">{affected} booked {affected === 1 ? "visit needs" : "visits need"} a new time or person. Listed on this page after you save.</p>}
                <Button size="cta" type="submit" disabled={!edit.name.trim() || !edit.kinds.length}>{edit.name.trim() && !edit.kinds.length ? "Choose what they do" : "Save"}</Button>
                {/* Only for someone added by mistake. With visits, a last day keeps the history */}
                {edit.id && !staffInUse(s, edit.id) && <Button type="button" variant="destructive" className="self-center" onClick={() => { const person = s.staff.find((x) => x.id === edit.id)!; if (act((st) => removeStaff(st, person.id), `${person.name} removed`, (st) => void st.staff.push(person)).ok) open(null); }}>Remove from the schedule</Button>}
              </FieldGroup>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
