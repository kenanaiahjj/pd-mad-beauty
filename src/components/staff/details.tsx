"use client";

import { AllergyBadge } from "@/components/allergy-badge";
import { Nothing } from "@/components/app-shell";
import { Line } from "@/components/customer/screen";
import { Badge } from "@/components/ui/badge";
import { getCustomer, getLounge, getService, getStaff, peso } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { clock, dateLabel, WEEKDAYS } from "@/lib/demo/time";

export function StaffDetails({ view }: { view: "Clients" | "Alerts" | "Profile" }) {
  const { state: s } = useDemo();
  const me = getStaff(s, s.staffId);
  const visits = s.bookings.filter((b) => b.status !== "cancelled" && b.lines.some((l) => l.staffId === me.id));
  const clients = s.customers.filter((c) => visits.some((b) => b.customerId === c.id));
  const alerts = visits.flatMap((b) => {
    if (b.day < s.day || ["completed", "no_show"].includes(b.status)) return [];
    const c = getCustomer(s, b.customerId);
    const warnings = [
      { bad: true, text: c.allergy && `Allergy: ${c.allergy}` },
      { bad: false, text: b.status === "pending_fee" && `${peso(b.fee)} fee unpaid` },
      { bad: false, text: b.status === "pending_review" && "In clinical review" },
    ].filter((w) => w.text);
    if (!warnings.length) return [];
    return b.lines.filter((l) => l.staffId === me.id && !l.done).map((line) => ({ b, c, line, warnings }));
  }).sort((x, y) => x.b.day.localeCompare(y.b.day) || x.line.start - y.line.start);

  /** Their next visit with this person, or else the last one. */
  const seen = (id: string) => {
    const lines = visits.filter((b) => b.customerId === id && b.status !== "no_show").flatMap((b) => b.lines.filter((l) => l.staffId === me.id).map((line) => ({ b, line }))).sort((x, y) => x.b.day.localeCompare(y.b.day) || x.line.start - y.line.start);
    const next = lines.find(({ b }) => b.day >= s.day && b.status !== "completed");
    const one = next ?? lines.at(-1);
    return one && `${next ? "Next" : "Last"}: ${dateLabel(one.b.day)}, ${getService(s, one.line.serviceId).name}`;
  };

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
      {view === "Clients" && (clients.length ? <ul className="rounded-3xl bg-card px-5 py-2">{clients.map((c) => (
        <li key={c.id} className="row flex flex-col items-start gap-2 wrap-anywhere">
          <div className="min-w-0"><h2 className="font-medium">{c.name}</h2><p className="text-sm">{seen(c.id)}</p>{c.notes && <p className="text-sm text-muted-foreground">{c.notes}</p>}</div>
          {c.allergy && <AllergyBadge allergy={c.allergy} />}
        </li>
      ))}</ul> : <Nothing>No clients yet</Nothing>)}
      {view === "Alerts" && (alerts.length ? <ul className="rounded-3xl bg-card px-5 py-2">{alerts.map(({ b, c, line, warnings }) => (
        <li key={line.id} className="row flex flex-col gap-2 wrap-anywhere">
          <Line label={<span className="font-medium">{c.name}</span>} detail={getService(s, line.serviceId).name}><span className="text-sm text-muted-foreground">{dateLabel(b.day)}, {clock(line.start)}</span></Line>
          <div className="flex flex-wrap gap-1.5">{warnings.map((w) => w.bad ? <AllergyBadge key="allergy" allergy={c.allergy} /> : <Badge key={String(w.text)} variant="warn">{w.text}</Badge>)}</div>
        </li>
      ))}</ul> : <Nothing>No alerts</Nothing>)}
    </main>
  );
}
