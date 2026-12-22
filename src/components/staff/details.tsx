"use client";

import { Nothing } from "@/components/app-shell";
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
      c.allergy && `Allergy: ${c.allergy}`,
      b.status === "pending_fee" && `${peso(b.fee)} fee unpaid`,
      b.status === "pending_review" && "Waiting for clinical review",
    ].filter(Boolean);
    if (!warnings.length) return [];
    return b.lines.filter((l) => l.staffId === me.id && !l.done).map((line) => ({ b, c, line, warnings }));
  }).sort((x, y) => x.b.day.localeCompare(y.b.day) || x.line.start - y.line.start);

  return (
    <main className="space-y-3">
      <h1 className="display px-2 py-3">{view}</h1>
      {view === "Profile" && (
        <div className="space-y-2 rounded-3xl bg-card p-5">
          <h2 className="text-lg font-medium">{me.name}, {me.role}</h2>
          <p>{getLounge(s, me.loungeId).name}</p>
          <p>Shift {clock(me.starts)} to {clock(me.ends)}</p>
          <p>Break {clock(me.breakStarts)} to {clock(me.breakEnds)}</p>
          {Object.entries(me.otherShifts).map(([d, x]) => <p key={d}>{WEEKDAYS[Number(d)]} {clock(x.starts)} to {clock(x.ends)}, break {clock(x.breakStarts)} to {clock(x.breakEnds)}</p>)}
          {me.lastDay && <p>Last day {dateLabel(me.lastDay)}</p>}
          <p>Days off · {[...me.daysOff.map((d) => WEEKDAYS[d]), ...me.datesOff.map((d) => dateLabel(d))].join(", ") || "None"}</p>
        </div>
      )}
      {view === "Clients" && (clients.length ? clients.map((c) => (
        <div key={c.id} className="space-y-1 rounded-3xl bg-card p-5 wrap-anywhere">
          <h2 className="text-lg font-medium">{c.name}</h2>
          {c.allergy && <p className="text-bad-foreground">Allergy: {c.allergy}</p>}
          {c.notes && <p>{c.notes}</p>}
        </div>
      )) : <Nothing>No assigned clients.</Nothing>)}
      {view === "Alerts" && (alerts.length ? alerts.map(({ b, c, line, warnings }) => (
        <div key={line.id} className="space-y-1 rounded-3xl bg-card p-5 wrap-anywhere">
          <h2 className="text-lg font-medium">{c.name} · {getService(s, line.serviceId).name}</h2>
          <p>{dateLabel(b.day)}, {clock(line.start)}</p>
          <p>{warnings.join(" · ")}</p>
        </div>
      )) : <Nothing>No alerts for upcoming visits.</Nothing>)}
    </main>
  );
}
