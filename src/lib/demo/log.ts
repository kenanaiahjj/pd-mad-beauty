// The activity log. It compares the data before and after each staff action, so no screen can forget to log one.
import { ROLES } from "./accounts.ts";
import { bookingName, getCustomer, getLounge, getService, getStaff, peso, startOf } from "./rules.ts";
import { clock, dateLabel } from "./time.ts";
import type { Booking, Closure, LogArea, Settings, State } from "./types.ts";

export const AREAS: LogArea[] = ["Bookings", "Customers", "Points", "Money", "Settings", "Access"];
const KEEP = 1000;

const SETTING: Record<keyof Settings, string> = {
  earlyOutcome: "early cancellation", lateOutcome: "late cancellation", noShowOutcome: "no-show policy",
  waiveWalkIn: "walk-in waiver", pointsBasis: "points basis", launchDay: "launch date",
  baselinePercent: "no-show baseline", asbirPercent: "Asbir Pay rate", settlementDays: "settlement delay",
  welcomeSponsor: "welcome point issuer", settlementRate: "settlement rate",
  flatFee: "the flat fee (₱)", percentFee: "the percentage fee", longMinutes: "long service minutes", highValue: "the high-value price (₱)", freeCancelHours: "free cancel hours",
  holdMinutes: "hold minutes", pesosPerPoint: "pesos for 1 point", pointValue: "the value of 1 point (₱)", welcomePoints: "welcome points", voucherStep: "the voucher step (₱)",
  voucherHours: "voucher hours", approvalAbove: "the manager approval limit (₱)", onlineMax: "services per online booking", expiryMonths: "months until points expire", smsCost: "the cost of one SMS (₱)",
};

type Change = { area: LogArea; loungeId: string; text: string };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const when = (b: Booking) => `${dateLabel(b.day)}, ${clock(startOf(b))}`;

/** What a staff action changed, in plain words. Notes, allergies and health answers are never written out. */
export function changes(before: State, after: State): Change[] {
  const out: Change[] = [];
  const add = (area: LogArea, loungeId: string, text: string) => out.push({ area, loungeId, text });
  const who = (id: string) => getCustomer(after, id).name;

  for (const c of after.customers) {
    const old = before.customers.find((x) => x.id === c.id);
    if (!old) add("Customers", "", `Registered ${c.name}`);
    else if (old.notes !== c.notes || old.allergy !== c.allergy) add("Customers", "", `Changed the notes or allergy for ${c.name}`);
    else if (old.email !== c.email) add("Customers", "", `Changed the email of ${c.name}`);
    else if (!old.verified && c.verified) add("Customers", "", `Verified the email of ${c.name}`);
  }

  for (const b of after.bookings) {
    const old = before.bookings.find((x) => x.id === b.id);
    const name = who(b.customerId);
    const say = (text: string) => add("Bookings", b.loungeId, text);
    if (!old) { say(`Booked ${name} for ${bookingName(after, b)}, ${when(b)}`); continue; }
    if (!old.review && b.review) say(`${b.review.outcome === "cleared" ? "Cleared" : "Did not clear"} ${name}'s drip on ${dateLabel(b.day)}`);
    else if (old.status !== b.status) {
      if (b.status === "checked_in") say(`Checked in ${name}`);
      else if (b.status === "completed") say(`Completed ${name}'s visit`);
      else if (b.status === "no_show") say(`Marked ${name} as a no-show`);
      else if (b.status === "cancelled") say(`Cancelled ${name}'s visit on ${when(b)}${b.reason ? `: ${b.reason}` : ""}`);
      else if (old.status === "checked_in") say(`Undid the check-in of ${name}`);
      else if (old.status === "no_show") say(`Undid the no-show of ${name}`);
    }
    if (old.day !== b.day || startOf(old) !== startOf(b)) say(`Moved ${name} from ${when(old)} to ${when(b)}`);
    for (const l of b.lines) {
      const was = old.lines.find((x) => x.id === l.id);
      if (was && was.staffId !== l.staffId) say(`Gave ${name}'s ${getService(after, l.serviceId).name} to ${getStaff(after, l.staffId).name}, from ${getStaff(after, was.staffId).name}`);
      if (was?.done && !l.done) say(`Reopened ${name}'s ${getService(after, l.serviceId).name}`);
      if (was && !was.done && l.done && b.status === "checked_in") say(`Finished ${name}'s ${getService(after, l.serviceId).name}`);
    }
  }

  for (const p of after.payments) {
    const old = before.payments.find((x) => x.id === p.id);
    for (const r of p.refunds.slice(old?.refunds.length ?? 0)) add("Money", p.loungeId, `Refunded ${peso(r.amount)} to ${who(p.customerId)}: ${r.reason}`);
  }

  for (const e of after.ledger) {
    if (before.ledger.some((x) => x.id === e.id)) continue;
    if (e.kind === "earn") add("Points", e.loungeId, `Added ${e.points} points to ${who(e.customerId)} for receipt ${e.receipt}, ${peso(e.bill)}${e.discount ? ` after a ${peso(e.discount)} POS discount` : ""}`);
    if (e.kind === "correction") add("Points", e.loungeId, `Corrected a sale for ${who(e.customerId)}: ${e.note}`);
  }

  for (const v of after.vouchers) {
    const old = before.vouchers.find((x) => x.code === v.code);
    const what = `${peso(v.value)} ${v.scenario === "a" ? "manual discount" : "voucher"} for ${who(v.customerId)}`;
    if (!old) add("Points", v.loungeId, v.scenario === "a" ? `Asked for a ${what}` : `Made a new ${what}`);
    else if (old.status !== v.status) {
      if (v.status === "used") add("Points", v.loungeId, `Used a ${what} on receipt ${v.receipt}`);
      else if (v.status === "expired") add("Points", v.loungeId, `${v.endReason ?? "Cancelled"} · ${what}`);
      else if (old.status === "awaiting_approval") add("Points", v.loungeId, `Approved a ${what}${v.approvedWithPin ? `, with the PIN of ${after.accounts.find((a) => a.id === v.approvedBy)?.name}` : ""}`);
      else if (old.status === "active") add("Points", v.loungeId, `Checked a ${what}`);
    }
  }
  for (const [key, note] of Object.entries(after.resolved)) if (before.resolved[key] !== note) add("Money", "", `Resolved a receipt that didn't match: ${note}`);

  for (const k of Object.keys(after.settings) as (keyof Settings)[]) {
    if (before.settings[k] !== after.settings[k]) add("Settings", "", `Changed ${SETTING[k]} from ${before.settings[k]} to ${after.settings[k]}`);
  }
  for (const [pair, on] of Object.entries(after.pairs)) if (before.pairs[pair] !== on) add("Settings", "", `${on ? "Allowed" : "Stopped"} ${pair.replace("+", " and ")} at the same time`);
  for (const x of after.services) {
    const old = before.services.find((y) => y.id === x.id);
    if (!old) { add("Settings", x.loungeId, `Added the service ${x.name}`); continue; }
    if (old.price !== x.price) add("Settings", x.loungeId, `Changed the price of ${x.name} from ${peso(old.price)} to ${peso(x.price)}`);
    if (old.active !== x.active) add("Settings", x.loungeId, `${x.active ? "Offered" : "Hid"} ${x.name}`);
    if (!same({ ...old, price: 0, active: true }, { ...x, price: 0, active: true })) add("Settings", x.loungeId, `Changed the service ${x.name}`);
  }
  for (const x of after.staff) {
    const old = before.staff.find((y) => y.id === x.id);
    if (!old) add("Settings", x.loungeId, `Added ${x.name} to the schedule`);
    else {
      if (old.lastDay !== x.lastDay) add("Settings", x.loungeId, x.lastDay ? `Set ${x.name}'s last day to ${dateLabel(x.lastDay)}` : `Put ${x.name} back on the schedule`);
      if (!same({ ...old, lastDay: "" }, { ...x, lastDay: "" })) add("Settings", x.loungeId, `Changed the schedule of ${x.name}`);
    }
  }
  for (const l of after.lounges) {
    const old = before.lounges.find((x) => x.id === l.id)!;
    const days = (c: Closure) => `${dateLabel(c.from)}${c.to === c.from ? "" : ` to ${dateLabel(c.to)}`}: ${c.reason}`;
    for (const c of l.closures) if (!old.closures.some((x) => x.id === c.id)) add("Settings", l.id, `Closed ${l.name} on ${days(c)}`);
    for (const c of old.closures) if (!l.closures.some((x) => x.id === c.id)) add("Settings", l.id, `Removed the closure of ${l.name} on ${days(c)}`);
    if (!same({ ...old, closures: [] }, { ...l, closures: [] })) add("Settings", l.id, `Changed the details of ${l.name}`);
  }
  const form = after.healthForm;
  if (!same(before.healthForm, form)) add("Settings", after.staff.find((x) => x.name === form.approvedBy)?.loungeId ?? "", `${form.version === before.healthForm.version ? "Approved" : "Changed and approved"} the health questions, version ${form.version}`);

  for (const a of after.accounts) {
    const old = before.accounts.find((x) => x.id === a.id);
    const lounge = a.loungeIds.length === 1 ? a.loungeIds[0] : "";
    const say = (text: string) => add("Access", lounge, text);
    if (!old) { say(`Invited ${a.name} as ${ROLES[a.role].label.toLowerCase()}`); continue; }
    if (old.status !== a.status) say(`Turned ${a.status === "off" ? "off" : "on"} access for ${a.name}`);
    else if (old.invited !== a.invited) say(`Sent ${a.name} a new invite`);
    if (old.role !== a.role) say(`Changed ${a.name} from ${ROLES[old.role].label.toLowerCase()} to ${ROLES[a.role].label.toLowerCase()}`);
    if (a.role !== "admin" && !same(old.loungeIds, a.loungeIds)) say(`Changed the lounges ${a.name} can see to ${a.loungeIds.map((id) => getLounge(after, id).name).join(", ")}`);
    if (old.name !== a.name || old.email !== a.email || old.staffId !== a.staffId) say(`Changed the account details of ${a.name}`);
  }
  return out;
}

export type View = "desk" | "me" | "admin" | "group";

/** Who is acting. Until sign-in exists, each staff view has one sample person using it. */
export function actor(s: State, view: View) {
  const account = view === "me" ? s.accounts.find((a) => a.staffId === s.staffId) : s.accounts.find((a) => a.id === s.using[view]);
  return { id: account?.id ?? "", name: account?.name ?? (view === "me" ? getStaff(s, s.staffId).name : "Unknown") };
}

export function record(before: State, after: State, now: number, view: View) {
  const { id, name } = actor(before, view);
  for (const c of changes(before, after)) after.log.push({ id: `G-${after.nextId++}`, at: now, accountId: id, who: name, ...c });
  if (after.log.length > KEEP) after.log.splice(0, after.log.length - KEEP);
}
