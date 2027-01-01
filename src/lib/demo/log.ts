// The activity log. It compares the data before and after each staff action, so no screen can forget to log one.
import { ROLES } from "./accounts.ts";
import { kindName } from "./catalog.ts";
import { bookingName, getCustomer, getLounge, getService, getStaff, peso, startOf } from "./rules.ts";
import { clock, dateLabel } from "./time.ts";
import { TEXT } from "./messages.ts";
import type { Booking, Closure, LogArea, MessageType, Settings, State } from "./types.ts";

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
    else if (!same([old.name, old.mobile, old.birthday, old.language, old.marketing], [c.name, c.mobile, c.birthday, c.language, c.marketing])) add("Customers", "", old.name === c.name ? `Changed the details of ${c.name}` : `Renamed ${old.name} to ${c.name}`);
    else if (!old.verified && c.verified) add("Customers", "", `Verified the email of ${c.name}`);
  }

  for (const c of before.customers) if (!after.customers.some((x) => x.id === c.id)) add("Customers", "", `Removed the registration of ${c.name}`);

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
      if (!was) say(`Added ${getService(after, l.serviceId).name} to ${name}'s visit`);
      if (was && was.serviceId !== l.serviceId) say(`Changed ${name}'s ${getService(after, was.serviceId).name} to ${getService(after, l.serviceId).name}`);
      if (was && was.staffId !== l.staffId) say(`Gave ${name}'s ${getService(after, l.serviceId).name} to ${getStaff(after, l.staffId).name}, from ${getStaff(after, was.staffId).name}`);
      if (was?.done && !l.done) say(`Reopened ${name}'s ${getService(after, l.serviceId).name}`);
      if (was && !was.done && l.done && b.status === "checked_in") say(`Finished ${name}'s ${getService(after, l.serviceId).name}`);
    }
  }

  for (const b of before.bookings) {
    const now = after.bookings.find((x) => x.id === b.id);
    for (const l of b.lines) if (now && !now.lines.some((x) => x.id === l.id)) add("Bookings", b.loungeId, `Took ${getService(after, l.serviceId).name} out of ${who(b.customerId)}'s visit`);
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
  for (const p of after.posDiscounts) if (!before.posDiscounts.some((x) => x.id === p.id)) add("Money", p.loungeId, `Added the POS discount on receipt ${p.receipt}`);
  for (const p of before.posDiscounts) if (!after.posDiscounts.some((x) => x.id === p.id)) add("Money", p.loungeId, `Removed the POS discount on receipt ${p.receipt}`);
  for (const key of Object.keys(before.resolved)) if (!after.resolved[key]) add("Money", "", "Reopened a receipt that doesn't match");
  for (const [key, note] of Object.entries(after.resolved)) if (before.resolved[key] !== note) add("Money", "", `Resolved a receipt that didn't match: ${note}`);

  for (const k of Object.keys(after.settings) as (keyof Settings)[]) {
    if (before.settings[k] !== after.settings[k]) add("Settings", "", `Changed ${SETTING[k]} from ${before.settings[k]} to ${after.settings[k]}`);
  }
  for (const [pair, on] of Object.entries(after.pairs)) if (before.pairs[pair] !== on) add("Settings", "", `${on ? "Allowed" : "Stopped"} ${pair.split("+").map((k) => kindName(after, k).toLowerCase()).join(" and ")} at the same time`);
  for (const [pair, on] of Object.entries(after.loungePairs)) if (!!before.loungePairs[pair] !== on) add("Settings", "", `${on ? "Allowed" : "Stopped"} ${pair.split("+").map((id) => getLounge(after, id).name).join(" and ")} in one online booking`);
  for (const x of after.services) {
    const old = before.services.find((y) => y.id === x.id);
    if (!old) { add("Settings", x.loungeId, `Added the service ${x.name}`); continue; }
    if (old.price !== x.price) add("Settings", x.loungeId, `Changed the price of ${x.name} from ${peso(old.price)} to ${peso(x.price)}`);
    if (!old.removed !== !x.removed) { add("Settings", x.loungeId, `${x.removed ? "Removed" : "Brought back"} the service ${x.name}`); continue; }
    if (old.active !== x.active) add("Settings", x.loungeId, `${x.active ? "Offered" : "Hid"} ${x.name}`);
    if (!same({ ...old, price: 0, active: true }, { ...x, price: 0, active: true })) add("Settings", x.loungeId, `Changed the service ${x.name}`);
  }
  // Only what was there before and after, since adding or removing isn't reordering
  const order = <T extends { id: string }>(list: T[], other: T[]) => list.filter((x) => other.some((y) => y.id === x.id)).map((x) => x.id);
  for (const l of after.lounges) {
    const at = (state: State) => state.services.filter((x) => x.loungeId === l.id && !x.removed);
    if (!same(order(at(before), at(after)), order(at(after), at(before)))) add("Settings", l.id, `Changed the order of services at ${l.name}`);
  }
  if (!same(order(before.kinds, after.kinds), order(after.kinds, before.kinds))) add("Settings", "", "Changed the order of service types");
  for (const x of after.staff) {
    const old = before.staff.find((y) => y.id === x.id);
    if (!old) add("Settings", x.loungeId, `Added ${x.name} to the schedule`);
    else {
      if (old.lastDay !== x.lastDay) add("Settings", x.loungeId, x.lastDay ? `Set ${x.name}'s last day to ${dateLabel(x.lastDay)}` : `Put ${x.name} back on the schedule`);
      if (old.loungeId !== x.loungeId) add("Settings", x.loungeId, `Moved ${x.name} from ${getLounge(before, old.loungeId).name} to ${getLounge(after, x.loungeId).name}`);
      if (!same({ ...old, lastDay: "", loungeId: "" }, { ...x, lastDay: "", loungeId: "" })) add("Settings", x.loungeId, `Changed the schedule of ${x.name}`);
    }
  }
  for (const x of before.staff) if (!after.staff.some((y) => y.id === x.id)) add("Settings", x.loungeId, `Removed ${x.name} from the schedule`);
  for (const k of after.kinds) {
    const old = before.kinds.find((x) => x.id === k.id);
    if (!old) add("Settings", "", `Added the service type ${k.name}`);
    else if (!same(old, k)) add("Settings", "", `Changed the service type ${k.name}`);
  }
  for (const k of before.kinds) if (!after.kinds.some((x) => x.id === k.id)) add("Settings", "", `Removed the service type ${k.name}`);
  for (const type of new Set([...Object.keys(before.wording), ...Object.keys(after.wording)]) as Set<MessageType>)
    if (!same(before.wording[type], after.wording[type])) add("Settings", "", `Changed the wording of “${(after.wording[type] ?? TEXT[type]).en.title}”`);
  for (const l of before.lounges) if (!after.lounges.some((x) => x.id === l.id)) add("Settings", "", `Removed the lounge ${l.name}`);
  for (const l of after.lounges) {
    const old = before.lounges.find((x) => x.id === l.id);
    if (!old) { add("Settings", l.id, `Added the lounge ${l.name}`); continue; }
    const days = (c: Closure) => `${dateLabel(c.from)}${c.to === c.from ? "" : ` to ${dateLabel(c.to)}`}: ${c.reason}`;
    for (const c of l.closures) if (!old.closures.some((x) => x.id === c.id)) add("Settings", l.id, `Closed ${l.name} on ${days(c)}`);
    for (const c of old.closures) if (!l.closures.some((x) => x.id === c.id)) add("Settings", l.id, `Removed the closure of ${l.name} on ${days(c)}`);
    if ((old.featured ?? "") !== (l.featured ?? "")) add("Settings", l.id, l.featured ? `Put ${getService(after, l.featured).name} on the banner at ${l.name}` : `Took down the banner at ${l.name}`);
    if (!same({ ...old, closures: [], featured: "" }, { ...l, closures: [], featured: "" })) add("Settings", l.id, `Changed the details of ${l.name}`);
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
  for (const a of before.accounts) if (!after.accounts.some((x) => x.id === a.id)) add("Access", "", `Cancelled the invite for ${a.name}`);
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
