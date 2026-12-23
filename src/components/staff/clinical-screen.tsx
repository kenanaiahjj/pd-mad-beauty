"use client";

import { useState } from "react";
import { AllergyBadge } from "@/components/allergy-badge";
import { Nothing } from "@/components/app-shell";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Line } from "@/components/customer/screen";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { act } from "@/lib/demo/act";
import { bookingName, getCustomer, getStaff, paidLeft, peso, reviewDrip, reviewMissed, startOf } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { clock, dateLabel, stamp } from "@/lib/demo/time";
import type { Booking } from "@/lib/demo/types";
import { HealthQuestions } from "./health-questions";
import { isClinical } from "./shell";

export function ClinicalScreen() {
  const { state: s } = useDemo();
  const me = getStaff(s, s.staffId);
  if (!isClinical(me.role)) return <main><h1 className="display px-2 pt-2 pb-5">Nurses and doctors only</h1><Nothing>Only a nurse or doctor can open health answers.</Nothing></main>;
  const waiting = s.bookings.filter((b) => b.status === "pending_review").sort((a, b) => a.day.localeCompare(b.day) || startOf(a) - startOf(b));
  const done = s.bookings.filter((b) => b.review).sort((a, b) => b.review!.at - a.review!.at).slice(0, 5);
  return (
    <main>
      <h1 className="display px-2 pt-2 pb-5">Health checks</h1>
      {!waiting.length && <Nothing>Nothing to review</Nothing>}
      <ul className="flex flex-col gap-3">{waiting.map((b) => <Review key={b.id} b={b} />)}</ul>
      {done.length > 0 && <>
        <h2 className="title px-2 pt-8 pb-3">Reviewed</h2>
        <ul className="rounded-3xl bg-card px-5 py-2">
          {done.map((b) => <li key={b.id} className="row"><Line label={<span className="font-medium">{getCustomer(s, b.customerId).name}</span>} detail={<>{b.review!.by}, {stamp(b.review!.at)}{b.review!.note && <span className="block">{b.review!.note}</span>}</>}>{b.review!.outcome === "cleared" ? <span className="text-muted-foreground">Cleared</span> : <Badge variant="bad">Not cleared</Badge>}</Line></li>)}
        </ul>
      </>}
      <HealthQuestions doctor={me.role === "Doctor"} />
    </main>
  );
}

function Review({ b }: { b: Booking }) {
  const { state: s, now } = useDemo();
  const late = reviewMissed(b, now);
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);
  const paid = paidLeft(s, b.id);
  const c = getCustomer(s, b.customerId);
  const decide = (outcome: "cleared" | "declined") => act((st, now) => reviewDrip(st, now, b.id, st.staffId, outcome, note), outcome === "cleared" ? "Cleared. The visit is confirmed." : paid ? "Not cleared. The fee is refunded in full." : "Not cleared. The visit is cancelled.");
  return (
    <li className="flex flex-col gap-5 rounded-3xl bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="title">{c.name}</p><p className="pt-0.5">{bookingName(s, b)}</p><p className="text-muted-foreground">{dateLabel(b.day)}, {clock(startOf(b))}</p></div>
        {c.allergy && <AllergyBadge allergy={c.allergy} />}
      </div>
      {b.health ? (
        <dl className="flex flex-col gap-3 border-t pt-4">
          {b.health.version !== s.healthForm.version && <p className="text-sm text-muted-foreground">Older questions, version {b.health.version}</p>}
          {b.health.asked.map(({ id, en }) => <div key={id} className="flex items-center justify-between gap-4"><dt>{en}</dt><dd>{b.health!.answers[id] ? <Badge variant="bad">Yes</Badge> : <span className="text-muted-foreground">No</span>}</dd></div>)}
          <div className="flex justify-between gap-4"><dt>Medicines</dt><dd className={b.health.medicines ? "text-right font-medium" : "text-muted-foreground"}>{b.health.medicines || "None given"}</dd></div>
        </dl>
      ) : (
        <p className="text-muted-foreground">Health form not filled in yet</p>
      )}
      {late && <p role="status" className="rounded-2xl bg-warn p-4 text-warn-foreground">This time has passed. Reception has to move the visit before you can clear it.</p>}
      <TextField label="Note" hint="Required if you don’t clear it" value={note} onChange={setNote} />
      <div className="flex gap-2 *:h-12 *:flex-1">
        <Button disabled={!b.health || late} onClick={() => decide("cleared")}>Clear</Button>
        <Button variant="destructive" disabled={!note.trim()} onClick={() => setAsking(true)}>Don’t clear</Button>
      </div>
      <ConfirmDialog open={asking} onOpenChange={setAsking} title={`Cancel ${c.name}’s visit?`} note={paid ? `The full ${peso(paid)} fee goes back to them.` : "There is no fee to return."} action="Don’t clear and cancel" onConfirm={() => decide("declined")} />
    </li>
  );
}
