"use client";

import Link from "next/link";
import { useState } from "react";
import { PageTitle } from "@/components/app-shell";
import { Line } from "@/components/customer/screen";
import { csvHref, DataTable } from "@/components/data-table";
import { amount, count } from "@/components/overview";
import { SelectField } from "@/components/select-field";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsItem, TabsPanel } from "@/components/fluid/tabs";
import { daily, metrics, monthly, period, weekly } from "@/lib/demo/reports";
import { getLounge, peso, reconcile, settlement, worth } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { addDays, dayOf, fullDate, stamp } from "@/lib/demo/time";

const Report = ({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) => (
  <Card className="gap-3"><CardHeader><CardTitle>{title}</CardTitle>{note && <CardDescription>{note}</CardDescription>}</CardHeader><CardContent>{children}</CardContent></Card>
);

const TABS = [["Daily", Daily], ["Weekly", Weekly], ["Monthly", Monthly], ["Targets", Targets], ["Tracking", Events]] as const;

export function ReportsScreen() {
  const [tab, setTab] = useState(0);
  return (
    <>
      <PageTitle title="Reports" />
      <Tabs aria-label="Report" idPrefix="report" selectedIndex={tab} onSelect={setTab} className="mb-3 flex-wrap">
        {TABS.map(([label], i) => <TabsItem key={label} index={i} label={label} className="max-sm:px-2.5" />)}
      </Tabs>
      {TABS.map(([label, Page], i) => <TabsPanel key={label} idPrefix="report" index={i} selectedIndex={tab} className="grid gap-3"><Page /></TabsPanel>)}
    </>
  );
}

function Daily() {
  const { state: s } = useDemo();
  const lines = reconcile(s, s.day);
  return (
    <>
      <Report title="By lounge" note={fullDate(s.day)}><DailyTable which="lounges" /></Report>
      <Report title="By staff" note="A visit with two staff counts for both. Its fee appears under the first."><DailyTable which="staff" /></Report>
      <Report title="Points against receipts">
        <div className="flex flex-col gap-3">
          <Line label="Matched">{lines.filter((r) => !r.problem).length}</Line>
          <Line label="Resolved">{lines.filter((r) => r.problem && r.resolved).length}</Line>
          <Line className="font-medium" label="To follow up">{lines.filter((r) => r.problem && !r.resolved).length}</Line>
          <Link href="/admin/reconciliation" className={buttonVariants({ variant: "outline", className: "mt-2 self-start" })}>Reconciliation</Link>
        </div>
      </Report>
    </>
  );
}

function DailyTable({ which }: { which: "lounges" | "staff" }) {
  const { state: s } = useDemo();
  const data = daily(s, s.day)[which];
  const add = (key: "bookings" | "checkedIn" | "pending" | "review" | "gross" | "fees" | "toDeduct") => data.reduce((n, r) => n + r[key], 0);
  return (
    <DataTable
      stack="wide"
      page={10}
      head={[{ label: which === "staff" ? "Staff" : "Lounge" }, { label: "Bookings", right: true }, { label: "Checked in", right: true }, { label: "Pending fee", right: true }, { label: "In review", right: true }, { label: "Before refunds", right: true }, { label: "Fees paid", right: true }, { label: "Deduct from bills", right: true }]}
      // No total by staff: a visit with two staff is in both their rows
      total={which === "lounges" ? ["Total", count(add("bookings")), count(add("checkedIn")), count(add("pending")), count(add("review")), amount(add("gross")), amount(add("fees")), amount(add("toDeduct"))] : undefined}
      rows={data.map((r, n) => ({ key: `${r.name}${n}`, sort: [r.name, r.bookings, r.checkedIn, r.pending, r.review, r.gross, r.fees, r.toDeduct], cells: [r.group ? `${r.name}, ${r.group}` : r.name, count(r.bookings), count(r.checkedIn), count(r.pending), count(r.review), amount(r.gross), amount(r.fees), amount(r.toDeduct)] }))}
    />
  );
}

function Weekly() {
  const { state: s } = useDemo();
  const w = weekly(s);
  const cols = [{ label: "Confirmed", right: true }, { label: "Unpaid releases", right: true }, { label: "No-shows", right: true }, { label: "Late cancels", right: true }];
  return (
    <>
      <Report title="By lounge" note={`${fullDate(w.from)} to ${fullDate(s.day)}. Rates are out of all confirmed visits, even if cancelled later.`}><DataTable head={[{ label: "Lounge" }, ...cols]} rows={w.lounges.map((l) => ({ key: l.name, cells: [l.name, l.bookings, l.released, l.noShow, l.late] }))} /></Report>
      <Report title="By service"><DataTable head={[{ label: "Service" }, { label: "Lounge" }, ...cols]} rows={w.services.map((x) => ({ key: x.name + x.lounge, cells: [x.name, x.lounge, x.bookings, x.released, x.noShow, x.late] }))} /></Report>
      <div className="@container"><div className="grid items-start gap-3 @2xl:grid-cols-2">
        <Report title="New bookings"><div className="flex flex-col gap-3"><Line label="Online">{w.online}</Line><Line label="Reception">{w.counter}</Line><Line label="Staff">{w.staff}</Line></div></Report>
        <Report title="New customers"><div className="flex flex-col gap-3"><Line label="Registered">{w.joined}</Line><Line label="Verified">{w.verified}</Line></div></Report>
      </div></div>
    </>
  );
}

function Monthly() {
  const { state: s } = useDemo();
  const year = Number(s.day.slice(0, 4));
  const now = Number(s.day.slice(5, 7));
  const months = Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(year, now - 1 - i, 1)).toISOString().slice(0, 7));
  const [month, setMonth] = useState(months[0]);
  const m = monthly(s, month);
  const owed = settlement(s, month);
  const label = (v: string) => new Date(`${v}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <>
      <SelectField compact label="Month" className="max-w-56" value={month} onChange={setMonth} options={months.map((v) => ({ value: v, label: label(v) }))} />
      <Report title="Fees by lounge" note="Simulated Asbir Pay, before charges and without store credit"><DataTable head={[{ label: "Lounge" }, { label: "Collected", right: true }, { label: "Forfeited", right: true }, { label: "Refunded", right: true }]} total={["Total", ...(["collected", "forfeited", "refunded"] as const).map((k) => amount(m.fees.reduce((n, f) => n + f[k], 0)))]} rows={m.fees.map((f) => ({ key: f.name, cells: [f.name, amount(f.collected), amount(f.forfeited), amount(f.refunded)] }))} /><Line className="border-t pt-4 font-medium" label="Net" detail={`${peso(m.provider.collected)} collected, ${peso(m.provider.refunded)} refunded`}>{peso(m.provider.collected - m.provider.refunded)}</Line></Report>
      <Report title="Points" note="Worth uses today’s point value"><DataTable head={[{ label: "Points" }, { label: "Number", right: true }, { label: "Worth", right: true }]} rows={([["Issued", m.issued], ["Redeemed", m.redeemed], ["Expired", m.expired], ["Closing balance", m.outstanding]] as const).map(([k, v]) => ({ key: k, cells: [k, v.toLocaleString("en-PH"), peso(worth(s, v))] }))} /></Report>
      <Report title="Settlement between lounges" note="The lounge that gave the points pays the one that took them"><DataTable empty="Nothing to settle" head={[{ label: "Pays" }, { label: "Receives" }, { label: "Points", right: true }, { label: "Amount", right: true }]} rows={owed.map((o) => ({ key: o.from + o.to, cells: [getLounge(s, o.from).name, getLounge(s, o.to).name, o.points, peso(o.amount)] }))} /></Report>
      <Report title="Vouchers" note="Without manual discounts"><div className="@container"><div className="grid gap-x-12 gap-y-3 @xl:grid-cols-2">
        <Line label="Made">{m.vouchers.generated}</Line><Line label="Validated">{m.vouchers.validated}</Line><Line label="Used">{m.vouchers.used}</Line><Line label="Expired">{m.vouchers.expired}</Line><Line label="Reissued">{m.vouchers.reissued}</Line><Line className="font-medium" label="Still open">{peso(m.vouchers.open)}</Line>
      </div></div></Report>
      <Report title="Points used by lounge" note={m.manual ? `Includes ${m.manual} manual discount${m.manual === 1 ? "" : "s"}` : undefined}><DataTable head={[{ label: "Lounge" }, { label: "Redemptions", right: true }, { label: "Value", right: true }]} total={["Total", count(m.redemptions.reduce((n, r) => n + r.count, 0)), amount(m.redemptions.reduce((n, r) => n + r.value, 0))]} rows={m.redemptions.map((r) => ({ key: r.name, cells: [r.name, count(r.count), amount(r.value)] }))} /></Report>
      <Report title="Messages by channel" note="Simulated prices"><DataTable head={[{ label: "Channel" }, { label: "Sent", right: true }, { label: "SMS segments", right: true }, { label: "Delivered", right: true }, { label: "Opened", right: true }, { label: "Cost", right: true }]} rows={m.channels.map((c) => ({ key: c.channel, cells: [c.channel, c.sent, c.segments ?? "—", c.delivered, c.opened, c.cost == null ? "Unknown" : peso(c.cost)] }))} /></Report>
    </>
  );
}

function Targets() {
  const { state: s, now } = useDemo();
  const { start, end } = period(s, now);
  const launch = s.settings.launchDay;
  const range = start > end ? "Launch is in the future." : `Results to ${fullDate(dayOf(end))}.`;
  return <Report title="First 90 days after launch" note={`${fullDate(launch)} to ${fullDate(addDays(launch, 89))}. ${range} Times are medians. Set the launch date in Rules.`}><DataTable stack="medium" head={[{ label: "Measure" }, { label: "Now", right: true }, { label: "Target", right: true }]} rows={metrics(s, now).map(([name, value, target]) => ({ key: name, cells: [name, value, target] }))} /></Report>;
}

function Events() {
  const { state: s } = useDemo();
  const reversed = s.reversedEvents ?? [];
  const rows = [...s.events, ...reversed.map((event) => ({ ...event, name: event.name + " (undone)" }))]
    .sort((a, b) => b.at - a.at);
  return (
    <Report title={`${s.events.length} events`} note={`${reversed.length ? `${reversed.length} undone. ` : ""}Kept in this browser until Mixpanel is connected`}>
      {rows.length > 0 && <a className={buttonVariants({ variant: "outline", className: "mb-4" })} download="events.csv" href={csvHref([["Event", "Time", "Properties"], ...rows.map((e) => [e.name, new Date(e.at).toISOString(), JSON.stringify(e.props)])])}>Export</a>}
      <DataTable stack="wide" empty="Nothing tracked yet. Book a visit to see events here." head={[{ label: "Event" }, { label: "Time" }, { label: "Details" }]} rows={rows.slice(0, 100).map((e, i) => ({ key: String(rows.length - i), cells: [e.name, stamp(e.at), <span key="p" className="block max-w-xl text-sm whitespace-normal text-muted-foreground">{Object.entries(e.props).filter(([, v]) => v !== "").map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(" ") : v}`).join(", ")}</span>] }))} />
      {rows.length > 100 && <p className="pt-4 text-muted-foreground">Latest 100 of {rows.length}. Export has them all.</p>}
    </Report>
  );
}
