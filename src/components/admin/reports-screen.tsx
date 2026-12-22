"use client";

import { useState } from "react";
import { PageTitle } from "@/components/app-shell";
import { csvHref, DataTable } from "@/components/data-table";
import { SelectField } from "@/components/select-field";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsItem, TabsPanel } from "@/components/fluid/tabs";
import { daily, metrics, monthly, period, weekly } from "@/lib/demo/reports";
import { getLounge, peso, reconcile, settlement, worth } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { addDays, dayOf, fullDate, stamp } from "@/lib/demo/time";

const Report = ({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) => (
  <Card><CardHeader><CardTitle>{title}</CardTitle>{note && <CardDescription>{note}</CardDescription>}</CardHeader><CardContent>{children}</CardContent></Card>
);

const TABS = [["Daily", Daily], ["Weekly", Weekly], ["Monthly", Monthly], ["Targets", Targets], ["Tracking", Events]] as const;

export function ReportsScreen() {
  const [tab, setTab] = useState(0);
  return (
    <>
      <PageTitle title="Reports" />
      <Tabs aria-label="Report" idPrefix="report" selectedIndex={tab} onSelect={setTab} className="mb-3 flex-wrap">
        {TABS.map(([label], i) => <TabsItem key={label} index={i} label={label} />)}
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
      <Report title="Bookings and fees by lounge" note={fullDate(s.day)}><DailyTable which="lounges" /></Report>
      <Report title="Bookings and fees by staff" note="Each visit counts for everyone assigned. The fee appears under the first staff member only. Net paid excludes refunds."><DailyTable which="staff" /></Report>
      <Report title="Points used against receipts"><p>{lines.filter((r) => !r.problem).length} matched, {lines.filter((r) => r.problem && r.resolved).length} resolved, {lines.filter((r) => r.problem && !r.resolved).length} to follow up. Open Reconciliation for the list.</p></Report>
    </>
  );
}

function DailyTable({ which }: { which: "lounges" | "staff" }) {
  const { state: s } = useDemo();
  return (
    <DataTable
      stack="wide"
      head={[{ label: which === "staff" ? "Staff" : "Lounge" }, { label: "Bookings", right: true }, { label: "Checked in", right: true }, { label: "Pending fee", right: true }, { label: "In review", right: true }, { label: "Gross paid", right: true }, { label: "Net paid", right: true }, { label: "To deduct", right: true }]}
      rows={daily(s, s.day)[which].map((r) => ({ key: r.name, cells: [r.group ? `${r.name}, ${r.group}` : r.name, r.bookings, r.checkedIn, r.pending, r.review, peso(r.gross), peso(r.fees), peso(r.toDeduct)] }))}
    />
  );
}

function Weekly() {
  const { state: s } = useDemo();
  const w = weekly(s);
  const cols = [{ label: "Confirmed", right: true }, { label: "Unpaid releases", right: true }, { label: "No-shows", right: true }, { label: "Late cancels", right: true }];
  return (
    <>
      <Report title="No-shows and late cancels by lounge" note={`${fullDate(w.from)} to ${fullDate(s.day)}. Both rates use visits that reached confirmation, including later cancellations.`}><DataTable head={[{ label: "Lounge" }, ...cols]} rows={w.lounges.map((l) => ({ key: l.name, cells: [l.name, l.bookings, l.released, l.noShow, l.late] }))} /></Report>
      <Report title="By service"><DataTable head={[{ label: "Service" }, { label: "Lounge" }, ...cols]} rows={w.services.map((x) => ({ key: x.name + x.lounge, cells: [x.name, x.lounge, x.bookings, x.released, x.noShow, x.late] }))} /></Report>
      <Report title="Bookings created this week"><p>{w.online} online, {w.counter} through reception, {w.staff} by staff.</p></Report>
      <Report title="New registrations"><p>{w.joined} new, {w.verified === "No data yet" ? "none to verify" : `${w.verified} verified`}.</p></Report>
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
      <SelectField label="Month" className="max-w-56" value={month} onChange={setMonth} options={months.map((v) => ({ value: v, label: label(v) }))} />
      <Report title="Fees by lounge" note={`Simulated Asbir Pay totals exclude store credit. ${peso(m.provider.collected)} collected less ${peso(m.provider.refunded)} refunded leaves ${peso(m.provider.collected - m.provider.refunded)} before charges. Forfeitures use the date the fee was kept.`}><DataTable head={[{ label: "Lounge" }, { label: "Collected", right: true }, { label: "Forfeited", right: true }, { label: "Refunded", right: true }]} rows={m.fees.map((f) => ({ key: f.name, cells: [f.name, peso(f.collected), peso(f.forfeited), peso(f.refunded)] }))} /></Report>
      <Report title="Points" note="Available points at month end or today for the current month. Peso estimates use the current point value."><DataTable head={[{ label: "Points" }, { label: "Number", right: true }, { label: "Worth", right: true }]} rows={([["Issued", m.issued], ["Redeemed", m.redeemed], ["Expired", m.expired], ["Closing balance", m.outstanding]] as const).map(([k, v]) => ({ key: k, cells: [k, v.toLocaleString("en-PH"), peso(worth(s, v))] }))} /></Report>
      <Report title="Settlement between lounges" note="The issuing lounge pays the redeeming lounge at the rate recorded when points were used."><DataTable empty="Nothing to settle this month." head={[{ label: "Pays" }, { label: "Receives" }, { label: "Points", right: true }, { label: "Amount", right: true }]} rows={owed.map((o) => ({ key: o.from + o.to, cells: [getLounge(s, o.from).name, getLounge(s, o.to).name, o.points, peso(o.amount)] }))} /></Report>
      <Report title="Vouchers" note={`Open value at period end. Excludes manual discounts. The lounge totals include ${m.manual} manual discount${m.manual === 1 ? "" : "s"}.`}><DataTable head={[{ label: "Made", right: false }, { label: "Validated", right: true }, { label: "Used", right: true }, { label: "Expired", right: true }, { label: "Reissued", right: true }, { label: "Still open", right: true }]} rows={[{ key: "v", cells: [m.vouchers.generated, m.vouchers.validated, m.vouchers.used, m.vouchers.expired, m.vouchers.reissued, peso(m.vouchers.open)] }]} /></Report>
      <Report title="Points used by lounge"><DataTable head={[{ label: "Lounge" }, { label: "Redemptions", right: true }, { label: "Value", right: true }]} rows={m.redemptions.map((r) => ({ key: r.name, cells: [r.name, r.count, peso(r.value)] }))} /></Report>
      <Report title="Messages by channel" note="Costs use simulated prices at send time. Unknown means a price was unavailable."><DataTable head={[{ label: "Channel" }, { label: "Sent", right: true }, { label: "SMS segments", right: true }, { label: "Delivered", right: true }, { label: "Opened", right: true }, { label: "Cost", right: true }]} rows={m.channels.map((c) => ({ key: c.channel, cells: [c.channel, c.sent, c.segments ?? "—", c.delivered, c.opened, c.cost == null ? "Unknown" : peso(c.cost)] }))} /></Report>
    </>
  );
}

function Targets() {
  const { state: s, now } = useDemo();
  const { start, end } = period(s, now);
  const launch = s.settings.launchDay;
  const range = start > end ? "Launch is in the future." : `Results through ${dayOf(end)}.`;
  return <Report title="First 90 days after launch" note={`${launch} to ${addDays(launch, 89)}. ${range} Set the launch date and four-week baseline in Rules. Visit rates use confirmed visits due by the cutoff. Member rates use people who joined in this period. Times are medians.`}><DataTable stack="medium" head={[{ label: "Measure" }, { label: "Now", right: true }, { label: "Target", right: true }]} rows={metrics(s, now).map(([name, value, target]) => ({ key: name, cells: [name, value, target] }))} /></Report>;
}

function Events() {
  const { state: s } = useDemo();
  const reversed = s.reversedEvents ?? [];
  const rows = [...s.events, ...reversed.map((event) => ({ ...event, name: event.name + " (undone)" }))]
    .sort((a, b) => b.at - a.at);
  return (
    <Report title={`${s.events.length} active events · ${reversed.length} undone`} note="Named to match the group’s Mixpanel. Stored in this browser until Mixpanel is connected.">
      {rows.length > 0 && <a className={buttonVariants({ variant: "outline", className: "mb-4" })} download="events.csv" href={csvHref([["Event", "Time", "Properties"], ...rows.map((e) => [e.name, new Date(e.at).toISOString(), JSON.stringify(e.props)])])}>Export</a>}
      <DataTable stack="wide" empty="Nothing tracked yet. Book a visit to see events here." head={[{ label: "Event" }, { label: "Time" }, { label: "Details" }]} rows={rows.slice(0, 100).map((e, i) => ({ key: String(rows.length - i), cells: [e.name, stamp(e.at), <span key="p" className="block max-w-xl text-sm whitespace-normal text-muted-foreground">{Object.entries(e.props).filter(([, v]) => v !== "").map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(" ") : v}`).join(", ")}</span>] }))} />
    </Report>
  );
}
