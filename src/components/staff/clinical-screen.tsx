"use client";

import { useState } from "react";
import { Nothing } from "@/components/app-shell";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { act } from "@/lib/demo/act";
import { bookingName, getCustomer, getStaff, reviewDrip, startOf } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { clock, dateLabel, stamp } from "@/lib/demo/time";
import type { Booking } from "@/lib/demo/types";
import { HealthQuestions } from "./health-questions";
import { isClinical } from "./shell";

export function ClinicalScreen() {
  const { state: s } = useDemo();
  const me = getStaff(s, s.staffId);
  if (!isClinical(me.role)) return <main><h1 className="display px-2 pt-2 pb-5">Clinical staff only</h1><Nothing>Health answers can only be opened by a nurse or doctor.</Nothing></main>;
  const waiting = s.bookings.filter((b) => b.status === "pending_review").sort((a, b) => a.day.localeCompare(b.day) || startOf(a) - startOf(b));
  const done = s.bookings.filter((b) => b.review).sort((a, b) => b.review!.at - a.review!.at).slice(0, 5);
  return (
    <main>
      <h1 className="display px-2 pt-2 pb-5">Clinical review</h1>
      {!waiting.length && <Nothing>No drips are waiting for review.</Nothing>}
      <ul className="flex flex-col gap-3">{waiting.map((b) => <Review key={b.id} b={b} />)}</ul>
      {done.length > 0 && <h2 className="px-2 pt-8 pb-3 font-heading text-xl font-medium">Reviewed</h2>}
      <ul className="flex flex-col gap-1.5">
        {done.map((b) => <li key={b.id} className="rounded-[24px] bg-card px-5 py-4"><span className="font-medium">{getCustomer(s, b.customerId).name}</span>, {b.review!.outcome === "cleared" ? "cleared" : "not cleared"} by {b.review!.by}, {stamp(b.review!.at)}{b.review!.note && `. ${b.review!.note}`}</li>)}
      </ul>
      <HealthQuestions doctor={me.role === "Doctor"} />
    </main>
  );
}

function Review({ b }: { b: Booking }) {
  const { state: s } = useDemo();
  const [note, setNote] = useState("");
  const c = getCustomer(s, b.customerId);
  const decide = (outcome: "cleared" | "declined") => act((st, now) => reviewDrip(st, now, b.id, st.staffId, outcome, note), outcome === "cleared" ? "Cleared. The visit is confirmed." : "Not cleared. The fee is refunded in full.");
  return (
    <li className="flex flex-col gap-4 rounded-[28px] bg-card p-5 shadow-(--shadow-card)">
      <div><p className="text-lg font-medium">{c.name}</p><p>{bookingName(s, b)}</p><p className="text-muted-foreground">{dateLabel(b.day)}, {clock(startOf(b))}</p></div>
      {c.allergy && <Badge variant="bad">Allergy: {c.allergy}</Badge>}
      {b.health ? (
        <dl className="flex flex-col gap-2">
          {b.health.version !== s.healthForm.version && <p className="text-sm text-muted-foreground">Answered version {b.health.version} of the questions. Version {s.healthForm.version} is in use now.</p>}
          {b.health.asked.map(({ id, en }) => <div key={id} className="flex items-center justify-between gap-4"><dt>{en}</dt><dd><Badge variant={b.health!.answers[id] ? "bad" : "secondary"}>{b.health!.answers[id] ? "Yes" : "No"}</Badge></dd></div>)}
          <div><dt className="text-muted-foreground">Medicines</dt><dd>{b.health.medicines || "None given"}</dd></div>
        </dl>
      ) : (
        <p>The customer hasn’t filled in the health form yet.</p>
      )}
      <TextField label="Note (needed if you don’t clear it)" value={note} onChange={setNote} />
      <div className="flex gap-2">
        <Button disabled={!b.health} onClick={() => decide("cleared")}>Clear for visit</Button>
        <Button variant="destructive" disabled={!note.trim()} onClick={() => decide("declined")}>Don’t clear</Button>
      </div>
    </li>
  );
}
