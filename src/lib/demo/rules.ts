// Every business rule in the brief, as plain functions on the state.
// Functions that change something edit the state they are given; the store passes them a copy.
import { messageText } from "./messages.ts";
import { addDays, clock, dateLabel, DAY, dayOf, HOUR, minuteOf, toMs, weekday, WEEKDAYS } from "./time.ts";
import type { Booking, Channel, Closure, Customer, Health, HealthQuestion, Hours, Kind, LedgerEntry, Line, Lounge, MessageType, Method, Payment, Picture, Service, Shift, Staff, State, Voucher } from "./types.ts";

export class RuleError extends Error {}
const fail = (message: string): never => {
  throw new RuleError(message);
};

export const peso = (n: number) => `${n < 0 ? "−" : ""}₱${Math.abs(n).toLocaleString("en-PH", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;

function find<T>(list: T[], test: (item: T) => boolean, what: string): T {
  return list.find(test) ?? fail(`${what} not found.`);
}
export const getService = (s: State, id: string) => find(s.services, (x) => x.id === id, "Service");
export const getStaff = (s: State, id: string) => find(s.staff, (x) => x.id === id, "Staff member");
export const getLounge = (s: State, id: string) => find(s.lounges, (x) => x.id === id, "Lounge");
export const getCustomer = (s: State, id: string) => find(s.customers, (x) => x.id === id, "Customer");
export const getBooking = (s: State, id: string) => find(s.bookings, (x) => x.id === id, "Booking");

/** Records an event with the names and properties in section 8 of the brief. */
export function track(s: State, now: number, name: string, source: Booking["source"] | "system", props: State["events"][number]["props"] = {}) {
  const { utm } = s;
  const booking = props.booking_id ? s.bookings.find((b) => b.id === props.booking_id) : undefined;
  const origin = source === "system" ? booking?.source ?? "pwa" : source;
  s.events.push({
    name,
    at: now,
    props: { platform: "web", utm_source: utm.source, utm_medium: utm.medium, utm_campaign: utm.campaign,
      ...props, source: origin, customer_id: props.customer_id || booking?.customerId || "anonymous",
      lounge_id: props.lounge_id || booking?.loungeId || "group" },
  });
}
const about = (b: Booking) => ({ booking_id: b.id, customer_id: b.customerId, lounge_id: b.loungeId });
const hoursBefore = (b: Booking, now: number) => Math.round((toMs(b.day, startOf(b)) - now) / HOUR);

const newId = (s: State, prefix: string) => `${prefix}-${s.nextId++}`;

// Bookings

export const startOf = (b: Booking) => Math.min(...b.lines.map((l) => l.start));
export const endOf = (b: Booking) => Math.max(...b.lines.map((l) => l.start + l.minutes));
export const bookingName = (s: State, b: Booking) => b.lines.map((l) => getService(s, l.serviceId).name).join(" + ");
export const isDrip = (s: State, serviceIds: string[]) => serviceIds.some((id) => getService(s, id).kind === "drip");
export const isUpcoming = (b: Booking) => ["pending_fee", "pending_review", "confirmed", "checked_in"].includes(b.status);
export const visitCount = (s: State, customerId: string) =>
  s.bookings.filter((b) => b.customerId === customerId && b.status === "completed").length;
/** Visits worth marking. A keepsake for the customer: no points or perks come with them. */
export const MILESTONES = [1, 5, 10, 25, 50, 100];
/** The milestones a customer has reached, each with the visit that reached it, and the next one. */
export function milestones(s: State, customerId: string) {
  const done = s.bookings.filter((b) => b.customerId === customerId && b.status === "completed").sort((a, b) => a.day.localeCompare(b.day) || startOf(a) - startOf(b));
  return {
    count: done.length,
    reached: MILESTONES.filter((n) => n <= done.length).map((visits) => ({ visits, booking: done[visits - 1] })),
    next: MILESTONES.find((n) => n > done.length),
  };
}
export const noShows = (s: State, customerId: string) =>
  s.bookings.filter((b) => b.customerId === customerId && b.status === "no_show").length;

export const pairKey = (a: Kind, b: Kind) => [a, b].sort().join("+");

/** Where a visit happens. Staff from another lounge come to it, and a drip never leaves the lounge with the nurse. */
export const hostLounge = (s: State, serviceIds: string[]) => {
  const services = serviceIds.map((id) => getService(s, id));
  return (services.find((x) => x.kind === "drip") ?? services[0]).loungeId;
};
/** True when the services belong to more than one lounge. */
export const isShared = (s: State, serviceIds: string[]) => new Set(serviceIds.map((id) => getService(s, id).loungeId)).size > 1;

/** Different staff, and the manager allows every pair of services to run at once. */
export function canRunTogether(s: State, picks: { serviceId: string; staffId?: string }[]) {
  if (picks.length < 2) return false;
  return picks.every((a, i) =>
    picks.slice(i + 1).every((b) => {
      if (a.staffId && a.staffId === b.staffId) return false;
      return s.pairs[pairKey(getService(s, a.serviceId).kind, getService(s, b.serviceId).kind)] === true;
    }),
  );
}

/** Whether customers can book these in one visit. From different lounges, the manager has to allow those lounges together, and everything runs at the same time. The counter can mix any. */
export function canCombine(s: State, serviceIds: string[]) {
  const lounges = [...new Set(serviceIds.map((id) => getService(s, id).loungeId))];
  if (lounges.length < 2) return true;
  return lounges.every((a, i) => lounges.slice(i + 1).every((b) => s.loungePairs[pairKey(a, b)])) && canRunTogether(s, serviceIds.map((serviceId) => ({ serviceId })));
}

/** Who does a service, with their lounge when they come over from another one. */
export function whoDoes(s: State, hostId: string, staffId: string) {
  const x = getStaff(s, staffId);
  return x.loungeId === hostId ? x.name : `${x.name}, ${getLounge(s, x.loungeId).name}`;
}

export const staffFor = (s: State, serviceId: string) => {
  const service = getService(s, serviceId);
  return s.staff.filter((x) => x.loungeId === service.loungeId && x.kinds.includes(service.kind) && !hasLeft(x, s.day));
};

// Opening hours and shifts

export const closureOn = (lounge: Lounge, day: string) => lounge.closures.find((c) => c.from <= day && day <= c.to);

/** Opening hours on a day, or null when the lounge is closed. */
export function hoursOn(lounge: Lounge, day: string): Hours | null {
  const d = weekday(day);
  if (closureOn(lounge, day) || lounge.closedDays.includes(d)) return null;
  return lounge.otherHours[d] ?? { opens: lounge.opens, closes: lounge.closes };
}

export const hasLeft = (x: Staff, day: string) => !!x.lastDay && x.lastDay < day;

/** Someone's own shift on a day, or null when they are off or have left. */
export function shiftOn(x: Staff, day: string): Shift | null {
  const d = weekday(day);
  if (hasLeft(x, day) || x.daysOff.includes(d) || x.datesOff.includes(day)) return null;
  return x.otherShifts[d] ?? { starts: x.starts, ends: x.ends, breakStarts: x.breakStarts, breakEnds: x.breakEnds };
}

/** Why nobody can book this person on a day, or "" when they work. */
export function awayWhy(s: State, x: Staff, day: string) {
  if (hasLeft(x, day)) return "No longer here";
  if (!hoursOn(getLounge(s, x.loungeId), day)) return "Closed";
  return shiftOn(x, day) ? "" : "Day off";
}

/** Inside the lounge's hours and the person's shift, and clear of their break. */
export function works(s: State, x: Staff, day: string, start: number, minutes: number) {
  const hours = hoursOn(getLounge(s, x.loungeId), day);
  const shift = shiftOn(x, day);
  const end = start + minutes;
  if (!hours || !shift) return false;
  if (start < hours.opens || end > hours.closes || start < shift.starts || end > shift.ends) return false;
  return !(start < shift.breakEnds && end > shift.breakStarts);
}

/** The lounge where the visit happens is open for all of it. */
function hostOpen(s: State, loungeId: string, day: string, lines: { start: number; minutes: number }[]) {
  const hours = hoursOn(getLounge(s, loungeId), day);
  return !!hours && lines.every((l) => l.start >= hours.opens && l.start + l.minutes <= hours.closes);
}

/** Visits from earlier days that nobody completed or marked as missed. */
export const leftOpen = (s: State) => s.bookings.filter((b) => b.day < s.day && ["confirmed", "checked_in"].includes(b.status)).sort((a, b) => a.day.localeCompare(b.day) || startOf(a) - startOf(b));

/** A drip nobody reviewed before its time. It needs a new time, or a refund. */
export const reviewMissed = (b: Booking, now: number) => b.status === "pending_review" && toMs(b.day, startOf(b)) <= now;

/** The person now works at another lounge than the one this service belongs to. */
export const movedAway = (s: State, l: { serviceId: string; staffId: string }) => getStaff(s, l.staffId).loungeId !== getService(s, l.serviceId).loungeId;

/** Booked visits that a closure, new hours, a day off, a move or a departure has left without anyone to do them. */
export const needsMoving = (s: State, now: number) =>
  s.bookings
    .filter((b) => ["pending_review", "confirmed"].includes(b.status) && toMs(b.day, startOf(b)) > now)
    .filter((b) => !hostOpen(s, b.loungeId, b.day, b.lines) || b.lines.some((l) => movedAway(s, l) || !works(s, getStaff(s, l.staffId), b.day, l.start, l.minutes)))
    .sort((a, b) => a.day.localeCompare(b.day) || startOf(a) - startOf(b));

function checkHours({ opens, closes }: Hours, on = "") {
  if (opens >= closes) fail(`Closing time must be after opening time${on}.`);
}
function checkShift({ starts, ends, breakStarts, breakEnds }: Shift, on = "") {
  if (starts >= ends) fail(`The shift must end after it starts${on}.`);
  if (breakStarts > breakEnds) fail(`The break must end after it starts${on}.`);
}
/** Drops different times for weekdays that are now off, and checks the rest. */
function cleanDays<T>(days: Record<number, T>, off: number[], check: (value: T, on: string) => void) {
  const kept = Object.entries(days).filter(([d]) => !off.includes(Number(d)));
  for (const [d, value] of kept) check(value, ` on ${WEEKDAYS[Number(d)]}`);
  return Object.fromEntries(kept) as Record<number, T>;
}

export type LoungeDetails = Omit<Lounge, "id" | "closures">;
export const loungeDetails = ({ name, short, color, logo, mark, image, address, phone, opens, closes, closedDays, otherHours }: Lounge): LoungeDetails =>
  ({ name, short, color, logo, mark, image, address, phone, opens, closes, closedDays, otherHours });

/** Opens a new lounge, or changes one when `id` is given. */
export function saveLounge(s: State, id: string, input: LoungeDetails) {
  const name = input.name.trim();
  const short = input.short.trim();
  const phone = input.phone.trim();
  if (!name || !short) fail("Enter a name and a short name.");
  if (phone && phone.replace(/\D/g, "").length < 7) fail("Enter a full phone number.");
  if (input.closedDays.length > 6) fail("The lounge must open on at least one day.");
  checkHours(input);
  if (s.lounges.some((l) => l.id !== id && l.name.toLowerCase() === name.toLowerCase())) fail("Another lounge already has that name.");
  const clean = { ...input, name, short, phone, address: input.address.trim(), otherHours: cleanDays(input.otherHours, input.closedDays, checkHours) };
  if (id) return void Object.assign(getLounge(s, id), clean);
  s.lounges.push({ ...clean, id: newId(s, "lounge"), closures: [] });
}

/** Closes one or more lounges. Visits already booked stay, and show up as needing a new time. */
export function addClosure(s: State, loungeIds: string[], input: Omit<Closure, "id">) {
  const reason = input.reason.trim();
  if (!loungeIds.length) fail("Choose at least one lounge.");
  if (!input.from || !input.to) fail("Choose the first and last day.");
  if (input.to < input.from) fail("The last day can't be before the first day.");
  if (input.to < s.day) fail("Those days have passed.");
  if (!reason) fail("Enter a reason. Customers see it.");
  for (const id of loungeIds) {
    const lounge = getLounge(s, id);
    lounge.closures.push({ id: newId(s, "X"), from: input.from, to: input.to, reason });
    lounge.closures.sort((a, b) => a.from.localeCompare(b.from));
  }
}

/** Changes one lounge's closure. */
export function saveClosure(s: State, loungeId: string, id: string, input: Omit<Closure, "id">) {
  const lounge = getLounge(s, loungeId);
  const old = find(lounge.closures, (c) => c.id === id, "Closure");
  addClosure(s, [loungeId], input);
  lounge.closures = lounge.closures.filter((c) => c !== old);
}

export function removeClosure(s: State, loungeId: string, id: string) {
  const lounge = getLounge(s, loungeId);
  lounge.closures = lounge.closures.filter((c) => c.id !== id);
}

/** Adds someone to the schedule, or changes them when they have an id. With another lounge they move there now, and visits they had at the old one need someone else. */
export function saveStaff(s: State, input: Staff) {
  const name = input.name.trim();
  if (!name) fail("Enter a name.");
  if (!input.kinds.length) fail("Choose at least one service.");
  if (input.daysOff.length > 6) fail("Leave at least one working day. If they are leaving, set their last day.");
  checkShift(input);
  const clean = { ...input, name, otherShifts: cleanDays(input.otherShifts, input.daysOff, checkShift) };
  if (!input.lastDay) delete clean.lastDay;
  getLounge(s, input.loungeId);
  const i = s.staff.findIndex((x) => x.id === input.id);
  if (i >= 0 && s.staff[i].loungeId !== input.loungeId) {
    if (s.bookings.some((b) => b.status === "checked_in" && b.lines.some((l) => l.staffId === input.id && !l.done))) fail(`${name} is with a customer. Finish that visit first.`);
    // What they can see follows them
    for (const a of s.accounts) if (a.staffId === input.id) a.loungeIds = [input.loungeId];
  }
  if (i >= 0) s.staff[i] = clean;
  else s.staff.push({ ...clean, id: newId(s, "staff") });
}

/** Only a doctor can change or approve the questions. Answers already given keep the questions they were given for. */
export function approveHealthForm(s: State, now: number, staffId: string, questions: HealthQuestion[]) {
  const doctor = getStaff(s, staffId);
  if (doctor.role !== "Doctor" || hasLeft(doctor, s.day)) fail("Only a doctor can approve the health questions.");
  const clean = questions.map((q) => ({ id: q.id || newId(s, "Q"), en: q.en.trim(), fil: q.fil.trim() }));
  if (!clean.length) fail("Keep at least one question.");
  if (clean.some((q) => !q.en || !q.fil)) fail("Write every question in English and Filipino.");
  const changed = JSON.stringify(clean) !== JSON.stringify(s.healthForm.questions);
  s.healthForm = { version: s.healthForm.version + (changed ? 1 : 0), questions: clean, approvedBy: doctor.name, approvedAt: now };
}

/** Cancelled bookings, no-shows and lapsed holds do not take up a slot. */
const blocks = (b: Booking, now: number) =>
  b.status !== "cancelled" && b.status !== "no_show" && !(b.status === "pending_fee" && b.holdUntil <= now);

export function isFree(s: State, now: number, staffId: string, day: string, start: number, minutes: number, buffer: number, ignore = "") {
  const staff = getStaff(s, staffId);
  const end = start + minutes;
  if (!works(s, staff, day, start, minutes)) return false;
  return !s.bookings.some(
    (b) =>
      b.id !== ignore &&
      b.day === day &&
      blocks(b, now) &&
      b.lines.some(
        (l) =>
          l.staffId === staffId &&
          start < l.start + l.minutes + getService(s, l.serviceId).buffer &&
          end + buffer > l.start,
      ),
  );
}

/** A visit this customer already has during these services. Nobody can be in two places at once. */
export const clashes = (s: State, now: number, customerId: string, day: string, lines: { start: number; minutes: number }[], ignore = "") =>
  s.bookings.find((b) => b.customerId === customerId && b.id !== ignore && b.day === day && b.status !== "completed" && blocks(b, now) &&
    b.lines.some((x) => lines.some((l) => l.start < x.start + x.minutes && x.start < l.start + l.minutes)));

export type Pick = { serviceId: string; staffId: string };

/** Lay out the services from a start time: side by side, or one after the other. */
export function layout(s: State, picks: Pick[], start: number, together: boolean) {
  let at = start;
  return picks.map((p) => {
    const service = getService(s, p.serviceId);
    const line = { ...p, start: at, minutes: service.minutes, price: service.price };
    if (!together) at += service.minutes + service.buffer;
    return line;
  });
}

const allFree = (s: State, now: number, day: string, lines: (Pick & { start: number; minutes: number })[], ignore = "") =>
  lines.every((l) => isFree(s, now, l.staffId, day, l.start, l.minutes, getService(s, l.serviceId).buffer, ignore));

/** A service, and everyone who may do it. */
export type Want = { serviceId: string; staffIds: string[] };

/** Whether each service can have a different person, so they can run side by side. */
export function enoughPeople(wants: Want[], taken: string[] = []): boolean {
  if (!wants.length) return true;
  return wants[0].staffIds.some((id) => !taken.includes(id) && enoughPeople(wants.slice(1), [...taken, id]));
}

/**
 * Open times on a day when any of several people would do, with who takes each service.
 * It asks who is free at each time instead of trying every combination of staff, so a large team stays quick.
 * `firstOnly` stops at the earliest. `walkIn` adds a start in the next few minutes. `customerId` leaves out times they already have a visit.
 */
export function openTimes(s: State, now: number, day: string, wants: Want[], together: boolean, { firstOnly = false, walkIn = false, customerId = "" } = {}) {
  const times = new Map<number, Pick[]>();
  if (!wants.length) return times;
  const host = hostLounge(s, wants.map((w) => w.serviceId));
  const hours = hoursOn(getLounge(s, host), day);
  if (!hours || (together && !canRunTogether(s, wants.map(({ serviceId }) => ({ serviceId }))))) return times;
  const blank = wants.map(({ serviceId }) => ({ serviceId, staffId: "" }));
  const starts: number[] = [];
  for (let start = hours.opens; start < hours.closes; start += 30) if (toMs(day, start) > now) starts.push(start);
  if (walkIn && day === dayOf(now)) {
    const soon = Math.ceil((minuteOf(now) + 1) / 5) * 5;
    if (soon >= hours.opens && !starts.includes(soon)) starts.unshift(soon);
  }
  for (const start of starts) {
    const lines = layout(s, blank, start, together);
    if (!hostOpen(s, host, day, lines) || (customerId && clashes(s, now, customerId, day, lines))) continue;
    const buffers = lines.map((l) => getService(s, l.serviceId).buffer);
    // Side by side needs a different person for each service
    const fill = (i: number, taken: string[]): string[] | null => {
      if (i === lines.length) return taken;
      for (const id of wants[i].staffIds) {
        if ((together && taken.includes(id)) || !isFree(s, now, id, day, lines[i].start, lines[i].minutes, buffers[i])) continue;
        const rest = fill(i + 1, [...taken, id]);
        if (rest) return rest;
        // One after the other, who takes this one makes no difference to the next
        if (!together) return null;
      }
      return null;
    };
    const people = fill(0, []);
    if (!people) continue;
    times.set(start, wants.map((w, i) => ({ serviceId: w.serviceId, staffId: people[i] })));
    if (firstOnly) break;
  }
  return times;
}

/** Start times when every chosen staff member is free for their whole service. */
export const openSlots = (s: State, now: number, day: string, picks: Pick[], together: boolean, walkIn = false, customerId = "") =>
  [...openTimes(s, now, day, picks.map((p) => ({ serviceId: p.serviceId, staffIds: [p.staffId] })), together, { walkIn, customerId }).keys()];

/** The earliest of those times in the next two weeks. */
export function earliestTime(s: State, now: number, wants: Want[], together: boolean, customerId = "") {
  for (let i = 0; i < 14; i++) {
    const day = addDays(s.day, i);
    for (const [start, picks] of openTimes(s, now, day, wants, together, { firstOnly: true, customerId })) return { day, start, picks };
  }
  return null;
}

/** The first open time in the next two weeks. */
export function firstOpen(s: State, now: number, picks: Pick[], together = false, customerId = "") {
  for (let i = 0; i < 14; i++) {
    const day = addDays(s.day, i);
    const [start] = openSlots(s, now, day, picks, together, false, customerId);
    if (start !== undefined) return { day, start };
  }
  return null;
}

/** The first open time for a service, with anyone who does it. */
export function firstOpenFor(s: State, now: number, serviceId: string, customerId = "") {
  return earliestTime(s, now, [{ serviceId, staffIds: staffFor(s, serviceId).map((x) => x.id) }], false, customerId);
}

/** New staff for some of a visit's services, by line id. */
export type Swaps = Record<string, string>;
const swapped = (b: Booking, swaps: Swaps) => b.lines.map((l) => ({ ...l, staffId: swaps[l.id] ?? l.staffId }));
const samePeople = (b: Booking, swaps: Swaps) => b.lines.every((l) => (swaps[l.id] ?? l.staffId) === l.staffId);
/** One person booked for two services of the same visit at once. */
const doubled = (lines: Line[]) =>
  lines.find((l) => lines.some((o) => o.id !== l.id && o.staffId === l.staffId && l.start < o.start + o.minutes && o.start < l.start + l.minutes));

/** Times a booking can move to. All its services move together. With new staff, the time it has now counts too. For `customerId`, times they already have another visit are left out. */
export function moveSlots(s: State, now: number, booking: Booking, day: string, swaps: Swaps = {}, customerId = "") {
  const hours = hoursOn(getLounge(s, booking.loungeId), day);
  if (!hours) return [];
  const first = startOf(booking);
  const same = samePeople(booking, swaps);
  const starts = new Set<number>();
  for (let start = hours.opens; start < hours.closes; start += 30) starts.add(start);
  if (day === booking.day) {
    if (same) starts.delete(first);
    else starts.add(first);
  }
  return [...starts].sort((a, b) => a - b).filter((start) => {
    if (toMs(day, start) <= now) return false;
    const lines = swapped(booking, swaps).map((l) => ({ ...l, start: l.start - first + start }));
    return !doubled(lines) && !(customerId && clashes(s, now, customerId, day, lines, booking.id)) && hostOpen(s, booking.loungeId, day, lines) && allFree(s, now, day, lines, booking.id);
  });
}

/** The reservation fee for a visit, and why it applies. */
export function feeFor(s: State, customerId: string, serviceIds: string[]) {
  const { flatFee, percentFee, longMinutes, highValue } = s.settings;
  const services = serviceIds.map((id) => getService(s, id)).filter((x) => x.feeRule !== "never");
  const big = services.filter((x) => x.kind === "drip" || x.minutes >= longMinutes || x.price >= highValue);
  if (big.length) {
    const amount = Math.round(big.reduce((sum, x) => sum + (x.price * percentFee) / 100, 0));
    return { amount, why: big.some((x) => x.kind === "drip") ? "Drips need a reservation fee." : "Long or high-value services need a reservation fee." };
  }
  if (!services.length) return { amount: 0, why: "" };
  if (noShows(s, customerId)) return { amount: flatFee, why: "A past visit was missed, so a fee applies." };
  if (!visitCount(s, customerId)) return { amount: flatFee, why: "First visits need a reservation fee." };
  if (services.some((x) => x.feeRule === "always")) return { amount: flatFee, why: "This service needs a reservation fee." };
  return { amount: 0, why: "" };
}

/** Walk-ins at the counter pay no fee, except for drips, which always need one. */
export const waivesFee = (s: State, via: Booking["via"] | undefined, serviceIds: string[]) =>
  via === "walk_in" && s.settings.waiveWalkIn && !isDrip(s, serviceIds);

export type NewBooking = {
  customerId: string;
  picks: Pick[];
  day: string;
  start: number;
  together: boolean;
  source: Booking["source"];
  via?: Booking["via"];
  health?: Health | null;
  /** How long the receptionist took, for the 60-second target. */
  seconds?: number;
  requestFee?: boolean;
};

export function createBooking(s: State, now: number, input: NewBooking) {
  const { customerId, picks, day, start, together, source } = input;
  getCustomer(s, customerId);
  if (!picks.length) fail("Choose a service.");
  if (source === "pwa" && picks.length > s.settings.onlineMax) fail(`Online bookings can have up to ${s.settings.onlineMax} services.`);
  const loungeId = hostLounge(s, picks.map((p) => p.serviceId));
  if (source === "pwa" && isShared(s, picks.map((p) => p.serviceId)) && !(together && canCombine(s, picks.map((p) => p.serviceId)))) fail("These can't be booked online in one visit. Call us to combine them.");
  for (const p of picks) {
    if (!getService(s, p.serviceId).active) fail("That service is not offered right now.");
    if (!staffFor(s, p.serviceId).some((x) => x.id === p.staffId)) fail("That staff member doesn't do this service.");
  }
  if (together && !canRunTogether(s, picks)) fail("These services can't be done at the same time.");
  const drip = isDrip(s, picks.map((p) => p.serviceId));
  // At the counter the customer fills in the form on their own phone, before the review.
  if (drip && source === "pwa" && !input.health?.consent) fail("Fill in the health form first.");
  const lines = layout(s, picks, start, together);
  if (!hostOpen(s, loungeId, day, lines) || !allFree(s, now, day, lines)) fail("That time was just taken. Choose another.");
  if (source === "pwa" && clashes(s, now, customerId, day, lines)) fail("You already have a visit at that time. Choose another.");
  const waived = source === "receptionist" && waivesFee(s, input.via, picks.map((p) => p.serviceId)) && !input.requestFee;
  const fee = waived ? 0 : feeFor(s, customerId, picks.map((p) => p.serviceId)).amount;
  const booking: Booking = {
    id: newId(s, "B"),
    customerId,
    loungeId,
    day,
    lines: lines.map((l) => ({ ...l, id: newId(s, "L"), done: false })),
    status: fee ? "pending_fee" : drip ? "pending_review" : "confirmed",
    source,
    via: input.via ?? (source === "pwa" ? "app" : source === "staff" ? "staff" : "walk_in"),
    fee,
    feeStatus: fee ? "due" : "none",
    holdUntil: fee ? now + s.settings.holdMinutes * 60_000 : 0,
    health: input.health ?? null,
    review: null,
    reminded: false,
    remindedSoon: false,
    reason: "",
    late: false,
    created: now,
  };
  if (booking.status === "confirmed") booking.confirmedAt = now;
  s.bookings.push(booking);
  track(s, now, "Booking Created", source, {
    ...about(booking), service_ids: picks.map((p) => p.serviceId), staff_ids: picks.map((p) => p.staffId), line_count: picks.length,
    is_multi_staff: new Set(picks.map((p) => p.staffId)).size > 1, booked_by: source, via: booking.via, lead_time_hours: hoursBefore(booking, now),
    fee_required: fee > 0, ...(input.seconds !== undefined ? { seconds_to_book: input.seconds } : {}),
  });
  if (!fee) notifyBooking(s, now, booking, drip ? "review" : "confirmed");
  return booking.id;
}

const needsReview = (s: State, b: Booking) => isDrip(s, b.lines.map((l) => l.serviceId));

const methodKey = (m: Method) => ({ GCash: "gcash", Maya: "maya", "QR Ph": "qrph", "Store credit": "credit" })[m];

/** For drips booked at the counter: the customer sends the form from their own phone. */
export function submitHealth(s: State, bookingId: string, health: Health) {
  const b = getBooking(s, bookingId);
  if (!needsReview(s, b) || b.review || !["pending_fee", "pending_review"].includes(b.status)) fail("This visit doesn't need a health form.");
  if (!health.consent) fail("Agree to share your answers first.");
  b.health = health;
}

export function recordPrompt(s: State, now: number, bookingId: string) {
  const booking = getBooking(s, bookingId);
  if (booking.status === "pending_fee" && booking.holdUntil > now) booking.promptedAt ??= now;
}

const money = (n: number) => Math.round(n * 100) / 100;

function beginPayment(s: State, now: number, b: Booking, method: Method) {
  if (b.status !== "pending_fee" || b.holdUntil <= now) fail("This payment hold ran out. Choose another time.");
  recordPrompt(s, now, b.id);
  const credit = Math.min(getCustomer(s, b.customerId).credit, b.fee);
  const amount = money(b.fee - credit);
  if (amount && method === "Store credit") fail("Choose a payment method for the balance.");
  if (amount) track(s, now, "Payment Started", "pwa", { ...about(b), amount, method: methodKey(method), points_applied: 0 });
  return { credit, amount };
}

/** What Asbir Pay's success webhook will do. Store credit is used first. */
export function payFee(s: State, now: number, bookingId: string, method: Method) {
  const b = getBooking(s, bookingId);
  const customer = getCustomer(s, b.customerId);
  const { credit, amount } = beginPayment(s, now, b, method);
  const pay = (amount: number, by: Method, creditFrom?: string[]) => {
    const id = newId(s, "P");
    const { asbirPercent, settlementDays } = s.settings;
    s.payments.push({
      id, bookingId, loungeId: b.loungeId, customerId: b.customerId, amount, method: by, status: "paid", at: now, refunds: [], creditFrom,
      providerFee: by !== "Store credit" && asbirPercent >= 0 ? money(amount * asbirPercent / 100) : undefined,
      settlementDay: by !== "Store credit" && settlementDays >= 0 ? addDays(dayOf(now), settlementDays) : undefined,
    });
    if (by !== "Store credit") track(s, now, "Payment Succeeded", "pwa", { ...about(b), payment_id: id, amount, method: methodKey(by) });
  };
  if (credit) {
    customer.credit = money(customer.credit - credit);
    let remaining = credit;
    const from: string[] = [];
    for (const origin of s.bookings.filter((x) => x.customerId === b.customerId && x.feeStatus === "credited")) {
      const available = origin.creditRemaining ?? paidLeft(s, origin.id);
      const used = Math.min(remaining, available);
      origin.creditRemaining = money(available - used);
      remaining = money(remaining - used);
      if (used) from.push(origin.id);
      if (!remaining) break;
    }
    pay(credit, "Store credit", from);
  }
  if (amount) pay(amount, method);
  b.paidAt = now;
  b.feeStatus = "paid";
  b.status = needsReview(s, b) ? "pending_review" : "confirmed";
  if (b.status === "confirmed") b.confirmedAt = now;
  notifyBooking(s, now, b, b.status === "pending_review" ? "review" : "confirmed");
  notifyBooking(s, now, b, "receipt", { amount: peso(b.fee) });
}

export function failPayment(s: State, now: number, bookingId: string, method: Method) {
  const b = getBooking(s, bookingId);
  const { amount } = beginPayment(s, now, b, method);
  if (!amount) fail("Store credit covers this fee.");
  s.payments.push({ id: newId(s, "P"), bookingId, loungeId: b.loungeId, customerId: b.customerId, amount, method, status: "failed", failureReason: "declined", at: now, refunds: [] });
  track(s, now, "Payment Failed", "pwa", { ...about(b), method: methodKey(method), failure_reason: "declined" });
}

export function reviewDrip(s: State, now: number, bookingId: string, staffId: string, outcome: "cleared" | "declined", note: string) {
  const b = getBooking(s, bookingId);
  const reviewer = getStaff(s, staffId);
  if (reviewer.role !== "Nurse" && reviewer.role !== "Doctor") fail("Only a nurse or doctor can review this.");
  if (b.status !== "pending_review") fail("This booking is not waiting for review.");
  if (outcome === "cleared" && reviewMissed(b, now)) fail("The visit time has passed. Reception has to move it first.");
  if (outcome === "cleared" && !b.health?.consent) fail("The customer hasn't filled in the health form yet.");
  if (outcome === "declined" && !note.trim()) fail("Add a reason.");
  b.review = { by: reviewer.name, outcome, note: note.trim(), at: now };
  track(s, now, "Clinical Review Completed", "staff", { ...about(b), outcome, reviewer_role: reviewer.role.toLowerCase() });
  if (outcome === "cleared") {
    b.status = "confirmed";
    b.confirmedAt = now;
    notifyBooking(s, now, b, "confirmed");
  } else {
    cancelBooking(s, now, bookingId, "lounge", "Health check", "staff");
  }
}

export const isFreeToChange = (s: State, now: number, b: Booking) => toMs(b.day, startOf(b)) - now >= s.settings.freeCancelHours * HOUR;

export const paidLeft = (s: State, bookingId: string) =>
  money(s.payments
    .filter((p) => p.bookingId === bookingId && p.status === "paid")
    .reduce((sum, p) => sum + p.amount - p.refunds.reduce((r, x) => r + x.amount, 0), 0));

/** Splits a refund by where it goes. The newest payment goes back first, so money paid on top of credit returns before the credit. */
export function refundSplit(s: State, bookingId: string, amount: number) {
  let left = amount;
  const parts = s.payments.filter((p) => p.bookingId === bookingId && p.status === "paid").reverse().map((payment) => {
    const part = money(Math.min(payment.amount - payment.refunds.reduce((sum, r) => sum + r.amount, 0), left));
    left = money(left - part);
    return { payment, part };
  }).filter((x) => x.part > 0);
  const credit = money(parts.filter((x) => x.payment.method === "Store credit").reduce((sum, x) => sum + x.part, 0));
  return { parts, credit, cash: money(amount - credit) };
}

/** Gives spent store credit back to the bookings it came from, so a manager can still refund it in cash. */
function returnCredit(s: State, now: number, payment: Payment, amount: number, reason: string) {
  const customer = getCustomer(s, payment.customerId);
  payment.refunds.push({ amount, reason, to: "Store credit", at: now });
  customer.credit = money(customer.credit + amount);
  let left = amount;
  const origins = s.bookings.filter((b) => b.customerId === customer.id && b.feeStatus === "credited" && b.id !== payment.bookingId);
  const listed = (b: Booking) => Number(payment.creditFrom?.includes(b.id) ?? false);
  for (const origin of origins.sort((a, b) => listed(b) - listed(a))) {
    const unused = origin.creditRemaining ?? paidLeft(s, origin.id);
    const part = money(Math.min(paidLeft(s, origin.id) - unused, left));
    if (part <= 0) continue;
    origin.creditRemaining = money(unused + part);
    left = money(left - part);
  }
}

function settleFee(s: State, now: number, b: Booking, outcome: State["settings"]["lateOutcome"], source: Booking["source"]) {
  if (b.feeStatus === "due") b.feeStatus = "none";
  if (!["paid", "partly_refunded"].includes(b.feeStatus)) return;
  const amount = paidLeft(s, b.id);
  if (outcome === "refund") {
    refund(s, now, b.id, amount, b.reason || "No-show policy", source);
  } else if (outcome === "credit") {
    const { parts, cash } = refundSplit(s, b.id, amount);
    for (const { payment, part } of parts) if (payment.method === "Store credit") returnCredit(s, now, payment, part, b.reason || "No-show policy");
    const customer = getCustomer(s, b.customerId);
    customer.credit = money(customer.credit + cash);
    b.creditRemaining = cash;
    b.feeStatus = "credited";
    track(s, now, "Refund Issued", source, { ...about(b), amount, refund_type: "credit", reason: b.reason || "No-show policy" });
  } else {
    b.feeStatus = "forfeited";
    b.forfeitedAt = now;
    b.forfeitedAmount = amount;
  }
}

export function cancelBooking(s: State, now: number, bookingId: string, by: "customer" | "lounge", reason = "", source: Booking["source"] = by === "customer" ? "pwa" : "receptionist") {
  const b = getBooking(s, bookingId);
  if (!["pending_fee", "pending_review", "confirmed"].includes(b.status)) fail("This visit can't be cancelled.");
  // Otherwise someone who never came could cancel and not count as a no-show
  if (source === "pwa" && toMs(b.day, startOf(b)) <= now) fail("This visit's time has come. Call the lounge to change it.");
  const early = isFreeToChange(s, now, b);
  b.status = "cancelled";
  b.late = by === "customer" && !early;
  b.reason = reason || (by === "customer" ? "Cancelled by customer" : "Cancelled by lounge");
  b.cancelledAt = now;
  settleFee(s, now, b, by === "lounge" ? "refund" : early ? s.settings.earlyOutcome : s.settings.lateOutcome, source);
  const outcome = { credited: "credit", refunded: "refund", forfeited: "forfeit" } as Partial<Record<Booking["feeStatus"], string>>;
  track(s, now, "Booking Cancelled", source, { ...about(b), hours_before: hoursBefore(b, now), cancelled_by: by, ...(outcome[b.feeStatus] ? { fee_outcome: outcome[b.feeStatus]! } : {}) });
  notifyBooking(s, now, b, "cancelled");
}

/** Refunds go back to the way the fee was paid, newest payment first. */
export function refund(s: State, now: number, bookingId: string, amount: number, reason: string, source: Booking["source"] = "staff") {
  const b = getBooking(s, bookingId);
  const customer = getCustomer(s, b.customerId);
  if (!reason.trim()) fail("Add a reason for the refund.");
  if (!(amount > 0)) fail("Enter an amount above zero.");
  if (money(amount) !== amount) fail("Use no more than two decimal places.");
  if (amount > paidLeft(s, bookingId)) fail(`Only ${peso(paidLeft(s, bookingId))} is left to refund.`);
  const credited = b.feeStatus === "credited";
  if (credited) {
    const available = b.creditRemaining ?? paidLeft(s, bookingId);
    if (amount > available || customer.credit < amount) fail("The customer has already used this credit.");
    customer.credit = money(customer.credit - amount);
    b.creditRemaining = money(available - amount);
  }
  const { parts, cash, credit } = refundSplit(s, bookingId, amount);
  for (const { payment, part } of parts) {
    if (payment.method === "Store credit") returnCredit(s, now, payment, part, reason.trim());
    else payment.refunds.push({ amount: part, reason: reason.trim(), to: payment.method, at: now });
  }
  b.feeStatus = paidLeft(s, bookingId) ? (credited ? "credited" : "partly_refunded") : "refunded";
  track(s, now, "Refund Issued", source, { ...about(b), amount, refund_type: !cash ? "credit" : amount === b.fee ? "full" : "partial", reason: reason.trim() });
  if (cash) notifyBooking(s, now, b, "refund", { amount: peso(cash) });
  if (credit) notifyBooking(s, now, b, "refund_credit", { amount: peso(credit) });
  return { cash, credit };
}

/** What the receptionist takes off the POS bill. */
export const toDeduct = (s: State, b: Booking) => (!["cancelled", "no_show"].includes(b.status) && ["paid", "partly_refunded"].includes(b.feeStatus) ? paidLeft(s, b.id) : 0);

export function reschedule(s: State, now: number, bookingId: string, day: string, start: number, by: "customer" | "lounge", swaps: Swaps = {}) {
  const b = getBooking(s, bookingId);
  if (!["pending_review", "confirmed"].includes(b.status)) fail("This visit can't be moved.");
  if (by === "customer" && !isFreeToChange(s, now, b)) fail(`Visits can be moved up to ${s.settings.freeCancelHours} hours before.`);
  if (by === "customer" && !samePeople(b, swaps)) fail("Only the lounge can change who does a visit.");
  for (const l of b.lines) if (swaps[l.id] && !staffFor(s, l.serviceId).some((x) => x.id === swaps[l.id])) fail("That staff member doesn't do this service.");
  if (!moveSlots(s, now, b, day, swaps, by === "customer" ? b.customerId : "").includes(start)) fail("That time was just taken. Choose another.");
  b.lines = swapped(b, swaps);
  // The customer is told only when the time changes.
  if (day === b.day && start === startOf(b)) return;
  track(s, now, "Booking Rescheduled", by === "customer" ? "pwa" : "receptionist", { ...about(b), hours_before: hoursBefore(b, now), moved_by: by });
  const shift = start - startOf(b);
  b.day = day;
  b.lines.forEach((l) => (l.start += shift));
  notifyBooking(s, now, b, "rescheduled");
}

/** The visit's services after one of them is dragged. A visit always moves as a whole; only the dragged service can change staff. */
export function linesAfter(b: Booking, lineId: string, start: number, staffId: string) {
  const shift = start - find(b.lines, (l) => l.id === lineId, "Service").start;
  return b.lines.map((l) => ({ ...l, start: l.start + shift, staffId: l.id === lineId ? staffId : l.staffId }));
}

/** Why a visit can't be dropped at this time and person, or "" if it can. */
export function dropProblem(s: State, now: number, bookingId: string, lineId: string, day: string, start: number, staffId: string) {
  const b = getBooking(s, bookingId);
  const staff = getStaff(s, staffId);
  if (b.status === "pending_fee") return "This visit can be moved after the fee is paid.";
  if (!["pending_review", "confirmed"].includes(b.status)) return "This visit can't be moved.";
  if (staff.loungeId !== getService(s, find(b.lines, (l) => l.id === lineId, "Service").serviceId).loungeId) return `${staff.name} works at ${getLounge(s, staff.loungeId).name}.`;
  const lines = linesAfter(b, lineId, start, staffId);
  const dragged = lines.find((l) => l.id === lineId)!;
  if (!staffFor(s, dragged.serviceId).some((x) => x.id === staffId)) return `${staff.name} doesn't do this service.`;
  const first = Math.min(...lines.map((l) => l.start));
  if (day !== b.day || first !== startOf(b)) {
    if (toMs(day, first) <= now) return "That time has passed.";
    const hours = hoursOn(getLounge(s, b.loungeId), day);
    if (!hours) return "The lounge is closed that day.";
    if (first < hours.opens) return "The lounge isn't open yet.";
    if (!hostOpen(s, b.loungeId, day, lines)) return `${getLounge(s, b.loungeId).name} closes before this visit ends.`;
  }
  const clash = doubled(lines);
  if (clash) return `${getStaff(s, clash.staffId).name} can't do both services at once.`;
  // At the same time, only the new person has to be free. The other services stay as they were.
  const moved = day !== b.day || first !== startOf(b) ? lines : [dragged];
  for (const l of moved) {
    const buffer = getService(s, l.serviceId).buffer;
    if (!isFree(s, now, l.staffId, day, l.start, l.minutes, buffer, b.id)) return `${getStaff(s, l.staffId).name} isn't free at ${clock(l.start)}.`;
  }
  return "";
}

/** Drag and drop on the staff calendar. The customer is told only when the time changes. */
export function moveVisit(s: State, now: number, bookingId: string, lineId: string, day: string, start: number, staffId: string) {
  const problem = dropProblem(s, now, bookingId, lineId, day, start, staffId);
  if (problem) fail(problem);
  const b = getBooking(s, bookingId);
  const lines = linesAfter(b, lineId, start, staffId);
  const first = Math.min(...lines.map((l) => l.start));
  const newTime = day !== b.day || first !== startOf(b);
  if (newTime) track(s, now, "Booking Rescheduled", "receptionist", { ...about(b), hours_before: hoursBefore(b, now), moved_by: "lounge" });
  b.day = day;
  b.lines = lines;
  if (!newTime) return;
  notifyBooking(s, now, b, "rescheduled");
}

// A visit's services

/** Why this service can't go in a visit, or "" if it can. An empty `lineId` adds it at the end; otherwise it takes that line's place. */
export function serviceProblem(s: State, now: number, bookingId: string, lineId: string, serviceId: string, staffId: string) {
  const b = getBooking(s, bookingId);
  if (!["pending_review", "confirmed", "checked_in"].includes(b.status) || b.day < s.day) return "This visit's services can't be changed.";
  const service = getService(s, serviceId);
  const old = b.lines.find((l) => l.id === lineId);
  if (!service.active) return "That service is not offered right now.";
  if (service.kind === "drip" || (old && isDrip(s, [old.serviceId]))) return "A drip needs its own booking, for the health check.";
  if (old?.done) return "That service is already finished.";
  if (b.lines.some((l) => l.id !== lineId && l.serviceId === serviceId)) return "That service is already in this visit.";
  if (!staffFor(s, serviceId).some((x) => x.id === staffId)) return "That staff member doesn't do this service.";
  const line = lineWith(s, now, b, lineId, serviceId, staffId);
  const lines = [...b.lines.filter((l) => l.id !== lineId), line];
  if (!hostOpen(s, b.loungeId, b.day, [line])) return `${getLounge(s, b.loungeId).name} closes before this would end.`;
  const over = b.lines.find((l) => l.id !== lineId && l.start < line.start + line.minutes && line.start < l.start + l.minutes);
  if (over && !canRunTogether(s, [over, line])) return `This runs into ${getService(s, over.serviceId).name}.`;
  if (doubled(lines) || !isFree(s, now, staffId, b.day, line.start, line.minutes, service.buffer, b.id)) return `${getStaff(s, staffId).name} isn't free at ${clock(line.start)}.`;
  return "";
}

function lineWith(s: State, now: number, b: Booking, lineId: string, serviceId: string, staffId: string): Line {
  const { minutes, price } = getService(s, serviceId);
  const old = b.lines.find((l) => l.id === lineId);
  const end = Math.max(...b.lines.map((l) => l.start + l.minutes + getService(s, l.serviceId).buffer));
  // Someone already here can't start an extra service in the past
  const soon = b.status === "checked_in" ? Math.ceil(minuteOf(now) / 5) * 5 : 0;
  return { id: lineId, serviceId, staffId, minutes, price: old?.serviceId === serviceId ? old.price : price, done: false, start: old?.start ?? Math.max(end, soon) };
}

/** Swaps a service for another at the same time, or adds one at the end. The reservation fee stays as it was. */
export function setVisitService(s: State, now: number, bookingId: string, lineId: string, serviceId: string, staffId: string) {
  const problem = serviceProblem(s, now, bookingId, lineId, serviceId, staffId);
  if (problem) fail(problem);
  const b = getBooking(s, bookingId);
  const line = lineWith(s, now, b, lineId, serviceId, staffId);
  if (lineId) b.lines = b.lines.map((l) => (l.id === lineId ? line : l));
  else b.lines.push({ ...line, id: newId(s, "L") });
}

/** Takes one service out. The others keep their times. */
export function removeVisitService(s: State, now: number, bookingId: string, lineId: string) {
  const b = getBooking(s, bookingId);
  const line = find(b.lines, (l) => l.id === lineId, "Service");
  if (!["pending_review", "confirmed", "checked_in"].includes(b.status) || b.day < s.day) fail("This visit's services can't be changed.");
  if (b.lines.length < 2) fail("A visit needs at least one service. Cancel the visit instead.");
  if (line.done) fail("That service is already finished.");
  if (isDrip(s, [line.serviceId])) fail("A drip can't be taken out. Cancel the visit instead.");
  const first = startOf(b);
  b.lines = b.lines.filter((l) => l.id !== lineId);
  if (startOf(b) !== first && b.status !== "checked_in") notifyBooking(s, now, b, "rescheduled");
}

/** Archives the last event of this name for a booking, so an undone tap doesn't count in reports. */
function untrack(s: State, now: number, name: string, bookingId: string) {
  const i = s.events.findLastIndex((e) => e.name === name && e.props.booking_id === bookingId);
  if (i < 0) return;
  const [event] = s.events.splice(i, 1);
  (s.reversedEvents ??= []).push({
    ...event,
    props: { ...event.props, reversed_at: new Date(now).toISOString() },
  });
}

export function undoCheckIn(s: State, bookingId: string, now: number) {
  const b = getBooking(s, bookingId);
  if (b.status !== "checked_in" || b.lines.some((l) => l.done)) fail("This visit has already started.");
  b.status = "confirmed";
  delete b.checkedInAt;
  untrack(s, now, "Checked In", bookingId);
}

export function undoNoShow(s: State, bookingId: string, now: number) {
  const b = getBooking(s, bookingId);
  if (b.status !== "no_show") fail("This visit isn't marked as a no-show.");
  if (["credited", "refunded"].includes(b.feeStatus)) fail("The fee has already been returned.");
  b.status = "confirmed";
  if (b.feeStatus === "forfeited") b.feeStatus = paidLeft(s, bookingId) < b.fee ? "partly_refunded" : "paid";
  delete b.forfeitedAt;
  delete b.forfeitedAmount;
  delete b.missedAt;
  untrack(s, now, "No Show Recorded", bookingId);
}

export function checkIn(s: State, now: number, bookingId: string, source: Booking["source"] = "receptionist") {
  const b = getBooking(s, bookingId);
  if (b.status === "pending_review") fail("The nurse or doctor has to clear this drip first.");
  if (b.status !== "confirmed") fail("Only confirmed visits can be checked in.");
  if (b.day > dayOf(now)) fail("This visit isn't today.");
  b.status = "checked_in";
  b.checkedInAt = now;
  track(s, now, "Checked In", source, { ...about(b), ...(b.day === dayOf(now) ? { minutes_late: Math.max(0, Math.round((now - toMs(b.day, startOf(b))) / 60_000)) } : { recorded_later: true }) });
}

export function markNoShow(s: State, now: number, bookingId: string) {
  const b = getBooking(s, bookingId);
  if (b.status !== "confirmed") fail("Only confirmed visits can be marked as a no-show.");
  if (toMs(b.day, startOf(b)) > now) fail("This visit hasn't started yet.");
  b.status = "no_show";
  b.missedAt = now;
  settleFee(s, now, b, s.settings.noShowOutcome, "receptionist");
  track(s, now, "No Show Recorded", "receptionist", { ...about(b), fee_forfeited: b.feeStatus === "forfeited", fee_amount: b.forfeitedAmount ?? 0 });
}

export function finishLine(s: State, bookingId: string, lineId: string) {
  const b = getBooking(s, bookingId);
  if (b.status !== "checked_in") fail("Check the customer in first.");
  find(b.lines, (l: Line) => l.id === lineId, "Service").done = true;
}

/** Takes back a tap on Finish, as long as the visit is still open. */
export function undoFinishLine(s: State, bookingId: string, lineId: string) {
  const b = getBooking(s, bookingId);
  if (b.status !== "checked_in") fail("This visit is already closed.");
  find(b.lines, (l: Line) => l.id === lineId, "Service").done = false;
}

/** Everyone has finished their part, so reception can take the payment. */
export const readyToPay = (b: Booking) => b.status === "checked_in" && b.lines.every((l) => l.done);

// Points

export const balance = (s: State, customerId: string) =>
  s.ledger.filter((e) => e.customerId === customerId).reduce((sum, e) => sum + e.points, 0);
export const pointsFor = (s: State, bill: number) => Math.floor(bill / s.settings.pesosPerPoint);
export const worth = (s: State, points: number) => points * s.settings.pointValue;
const clean = (receipt: string) => receipt.trim().toUpperCase();
/** Every earn entry reserves its receipt, including the latest corrected number. */
export const receiptUsed = (s: State, receipt: string, except = "") =>
  s.ledger.some((e) => e.kind === "earn" && e.id !== except && e.receipt === clean(receipt));

/** One receipt is one customer's sale at one lounge, for points and vouchers alike. */
function checkReceiptOwner(s: State, receipt: string, customerId: string, loungeId: string) {
  const uses = [...s.ledger.filter((e) => e.kind === "earn" && e.receipt === receipt), ...s.vouchers.filter((v) => v.status === "used" && v.receipt === receipt)];
  if (uses.some((x) => x.customerId !== customerId)) fail(`Receipt ${receipt} belongs to another customer.`);
  const other = uses.find((x) => x.loungeId !== loungeId);
  if (other) fail(`Receipt ${receipt} is from ${getLounge(s, other.loungeId).name}.`);
}

function addLedger(s: State, now: number, entry: Partial<State["ledger"][number]> & { customerId: string; points: number; kind: State["ledger"][number]["kind"] }) {
  s.ledger.push({ id: newId(s, "E"), loungeId: "", receipt: "", bill: 0, bookingId: "", voucherCode: "", note: "", at: now, ...entry });
}

/** Posts the POS sale. If there is a visit today, this completes it. */
export function creditPoints(s: State, now: number, input: { customerId: string; loungeId: string; receipt: string; bill: number; bookingId?: string; method?: "qr" | "email_search"; /** Taken off in the POS, apart from vouchers. The bill is already after it. */ discount?: number }) {
  const receipt = clean(input.receipt);
  if (!receipt) fail("Enter the POS receipt number.");
  if (!(input.bill > 0)) fail("Enter the bill total.");
  if (input.discount !== undefined && !(input.discount >= 0)) fail("Enter the discount as an amount above zero.");
  if (receiptUsed(s, receipt)) fail(`Receipt ${receipt} has already earned points.`);
  checkReceiptOwner(s, receipt, input.customerId, input.loungeId);
  if (input.bookingId) {
    const b = getBooking(s, input.bookingId);
    if (b.customerId !== input.customerId) fail("That visit belongs to someone else.");
    if (b.loungeId !== input.loungeId) fail(`That visit is at ${getLounge(s, b.loungeId).name}.`);
    if (b.status !== "checked_in") fail("Check the customer in first.");
    b.status = "completed";
    b.completedAt = now;
    b.deductedAt = now;
    b.deductedAmount = toDeduct(s, b);
    b.lines.forEach((l) => (l.done = true));
    track(s, now, "Visit Completed", "receptionist", { ...about(b), pos_receipt_no: receipt, pos_amount: input.bill });
  }
  const points = pointsFor(s, input.bill);
  addLedger(s, now, { customerId: input.customerId, loungeId: input.loungeId, points, kind: "earn", postedBy: s.using.desk, basis: s.settings.pointsBasis, rate: s.settings.pesosPerPoint, receipt, bill: input.bill, bookingId: input.bookingId ?? "", ...(input.discount ? { discount: input.discount } : {}) });
  track(s, now, "Points Earned", "receptionist", { customer_id: input.customerId, lounge_id: input.loungeId, points, pos_amount: input.bill, pos_receipt_no: receipt, credit_method: input.method ?? "email_search" });
  // A visit that reached a milestone opens from the message. Otherwise it opens the wallet
  const reached = input.bookingId && milestones(s, input.customerId).reached.some((m) => m.booking.id === input.bookingId);
  notify(s, now, input.customerId, "earned", { points: String(points) }, reached ? input.bookingId : "");
  return points;
}

/** What a sale has earned so far, including corrections. */
export const postedPoints = (s: State, sale: LedgerEntry) =>
  s.ledger.filter((e) => e.kind === "correction" && e.corrects === sale.id).reduce((n, e) => n + e.points, sale.points);

/** What a sale earns for a new bill, at the rate it was posted with. */
export function salePoints(s: State, sale: LedgerEntry, bill: number) {
  if (bill === sale.bill) return postedPoints(s, sale);
  return Math.floor(bill / (sale.rate ?? s.settings.pesosPerPoint));
}

/** What the customer would have after a correction. Below zero means they already spent those points. */
export const balanceAfter = (s: State, sale: LedgerEntry, bill: number) => balance(s, sale.customerId) + salePoints(s, sale, bill) - postedPoints(s, sale);

/** Managers never edit a posted entry's points: the difference is added as a new entry. */
export function correctSale(s: State, now: number, entryId: string, receiptInput: string, bill: number, note: string, belowZero = false) {
  const entry = find(s.ledger, (e) => e.id === entryId && e.kind === "earn", "Sale");
  const receipt = clean(receiptInput);
  if (!note.trim()) fail("Add a reason for the change.");
  if (!receipt) fail("Enter the POS receipt number.");
  if (!(bill > 0)) fail("Enter the bill total.");
  if (receiptUsed(s, receipt, entryId)) fail(`Receipt ${receipt} has already earned points.`);
  const difference = salePoints(s, entry, bill) - postedPoints(s, entry);
  if (difference < 0 && balanceAfter(s, entry, bill) < 0 && !belowZero) fail(`This leaves ${balanceAfter(s, entry, bill)} points. Confirm it first.`);
  addLedger(s, now, { customerId: entry.customerId, loungeId: entry.loungeId, points: difference, postedBy: s.using.admin, corrects: entry.id, bookingId: entry.bookingId, kind: "correction", note: `${note.trim()} (was ${entry.receipt}, ${peso(entry.bill)})` });
  entry.receipt = receipt;
  entry.bill = bill;
}

// Vouchers

export function makeVoucher(s: State, now: number, customerId: string, value: number) {
  const { voucherStep, voucherHours, pointValue } = s.settings;
  if (!getCustomer(s, customerId).verified) fail("Verify your email before using points.");
  if (!(value > 0) || value % voucherStep) fail(`Vouchers go up in steps of ${peso(voucherStep)}.`);
  const points = Math.ceil(value / pointValue);
  if (points > balance(s, customerId)) fail("You don't have enough points.");
  const v = addVoucher(s, now, { customerId, points, value, scenario: "b", status: "active", expires: now + voucherHours * HOUR });
  track(s, now, "Voucher Generated", "pwa", { customer_id: customerId, voucher_id: v.code, points, peso_value: value, reward_id: "" });
  return v.code;
}

function addVoucher(s: State, now: number, input: Partial<Voucher> & Required2<Voucher, "customerId" | "points" | "value" | "scenario" | "status" | "expires">) {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code: string;
  do {
    // Codes are worth money, so they come from the secure generator.
    code = `MB-${Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => letters[n % 32]).join("")}`;
  } while (s.vouchers.some((v) => v.code === code));
  const v: Voucher = { code, confirmCode: "", created: now, loungeId: "", receipt: "", approvedBy: "", validated: 0, ...input };
  s.vouchers.push(v);
  addLedger(s, now, { customerId: v.customerId, points: -v.points, kind: "voucher", voucherCode: code });
  return v;
}

/** Scenario A, kept as an exception: the customer confirms, then a manager approves. */
export function requestDiscount(s: State, now: number, customerId: string, points: number, loungeId: string) {
  if (!getCustomer(s, customerId).verified) fail("The customer has to verify their email first.");
  if (!Number.isInteger(points) || points <= 0) fail("Enter the points to use.");
  if (points > balance(s, customerId)) fail("The customer doesn't have enough points.");
  const confirmCode = String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));
  return addVoucher(s, now, { customerId, points, value: worth(s, points), scenario: "a", status: "awaiting_customer", expires: now + 10 * 60_000, loungeId, validated: now, validatedBy: s.using.desk, confirmCode }).code;
}

export function confirmDiscount(s: State, now: number, code: string, digits: string) {
  const v = getVoucher(s, code);
  if (v.status !== "awaiting_customer" || v.expires <= now) fail("This discount has expired. Ask the receptionist to start again.");
  if (v.confirmCode !== digits.trim()) fail("That code doesn't match the receptionist's screen.");
  v.confirmedAt = now;
  v.confirmCode = "";
  v.status = "awaiting_approval";
}

/** Replaces a voucher that was locked but never reached the POS. */
export function reissueVoucher(s: State, now: number, code: string) {
  const v = getVoucher(s, code);
  if (v.scenario !== "b" || v.status !== "locked") fail("Only a locked voucher can be reissued.");
  if (v.expires <= now) fail("The voucher expired.");
  expire(s, now, v, "Reissued");
  const next = addVoucher(s, now, { customerId: v.customerId, points: v.points, value: v.value, scenario: "b",
    replacementFor: code, expires: now + s.settings.voucherHours * HOUR, status: "active" });
  track(s, now, "Voucher Generated", "staff", { customer_id: v.customerId, lounge_id: v.loungeId, voucher_id: next.code,
    points: v.points, peso_value: v.value, reward_id: "", replaces: code, actor_id: s.using.admin });
  return next.code;
}

export function getVoucher(s: State, code: string): Voucher {
  const wanted = code.trim().toUpperCase().replace(/^MB-?/, "MB-");
  return s.vouchers.find((v) => v.code === wanted) ?? fail("No voucher has that code.");
}

/** Locks the code at once, so it can't be used at another counter. */
export function validateVoucher(s: State, now: number, code: string, loungeId: string) {
  const v = getVoucher(s, code);
  if (!getCustomer(s, v.customerId).verified) fail("Verify the email before validating.");
  if (v.status === "used") fail(`Already used on receipt ${v.receipt}.`);
  if (v.status === "expired" || (v.status === "active" && v.expires <= now)) fail("This voucher has expired. The points went back to the customer.");
  if (v.scenario === "a") fail("This is a manual discount, not a voucher.");
  if (v.status !== "active") fail("This voucher is already locked at a counter.");
  v.loungeId = loungeId;
  v.validated = now;
  v.validatedBy = s.using.desk;
  v.status = v.value > s.settings.approvalAbove ? "awaiting_approval" : "locked";
  track(s, now, "Voucher Validated", "receptionist", { customer_id: v.customerId, voucher_id: v.code, validated_by: v.validatedBy, lounge_id: loungeId });
  return v.code;
}

export function decideVoucher(s: State, now: number, code: string, approve: boolean, by = s.using.admin) {
  const v = getVoucher(s, code);
  if (v.status !== "awaiting_approval") fail("This voucher is not waiting for approval.");
  if (v.expires <= now) fail("This voucher has expired.");
  if (approve) {
    v.status = "locked";
    v.approvedBy = by;
    v.approvedAt = now;
  } else {
    expire(s, now, v, "Not approved");
  }
}

export const PIN_TRIES = 5;
/** A manager approves on the reception tablet. Returns the outcome instead of refusing, so that wrong tries are counted. */
export function approveWithPin(s: State, now: number, code: string, pin: string): "ok" | "wrong" | "locked" {
  const v = getVoucher(s, code);
  if ((v.pinTries ?? 0) >= PIN_TRIES) return "locked";
  const manager = s.accounts.find((a) => a.pin && a.pin === pin.trim() && a.status === "active" && (a.role === "admin" || (a.role === "manager" && a.loungeIds.includes(v.loungeId))));
  if (!manager) {
    v.pinTries = (v.pinTries ?? 0) + 1;
    return v.pinTries >= PIN_TRIES ? "locked" : "wrong";
  }
  decideVoucher(s, now, code, true, manager.id);
  v.approvedWithPin = true;
  return "ok";
}

export function redeemVoucher(s: State, now: number, code: string, receipt: string) {
  const v = getVoucher(s, code);
  if (v.status === "awaiting_approval") fail("A manager has to approve this voucher first.");
  if (v.status !== "locked") fail("Validate the voucher first.");
  if (!clean(receipt)) fail("Enter the POS receipt number.");
  if (v.expires <= now) fail("This voucher has expired.");
  if (!getCustomer(s, v.customerId).verified) fail("Verify the email before redeeming.");
  checkReceiptOwner(s, clean(receipt), v.customerId, v.loungeId);
  // Points come from the bill after vouchers, so a sale that was entered first is corrected here.
  const sale = s.ledger.find((e) => e.kind === "earn" && e.receipt === clean(receipt) && e.customerId === v.customerId && e.loungeId === v.loungeId);
  const net = sale && (sale.basis ?? s.settings.pointsBasis) === "net" ? money(sale.bill - v.value) : null;
  if (net !== null && net < 0) fail("The voucher is worth more than the bill on this receipt.");
  v.usedAt = now;
  v.settlementRate = s.settings.settlementRate;
  v.origins = pointSources(s)[v.code] ?? {};
  v.receipt = clean(receipt);
  v.status = "used";
  track(s, now, "Points Redeemed", "receptionist", {
    customer_id: v.customerId, lounge_id: v.loungeId, points: v.points, peso_value: v.value, scenario: v.scenario, pos_receipt_no: v.receipt,
    earned_lounge_ids: Object.keys(v.origins), approved_by: v.approvedBy,
  });
  notify(s, now, v.customerId, "redeemed", { amount: peso(v.value) });
  if (!sale || net === null) return 0;
  const difference = salePoints(s, sale, net) - postedPoints(s, sale);
  if (difference) addLedger(s, now, { customerId: v.customerId, loungeId: v.loungeId, points: difference, postedBy: s.using.desk, corrects: sale.id, bookingId: sale.bookingId, kind: "correction", note: `Voucher ${v.code} used on receipt ${v.receipt}` });
  sale.bill = net;
  return difference;
}

export function cancelVoucher(s: State, now: number, code: string) {
  const v = getVoucher(s, code);
  if (v.scenario !== "b" || !["locked", "awaiting_approval"].includes(v.status)) fail("This voucher cannot be released.");
  expire(s, now, v, v.expires <= now ? "Voucher expired" : "Released");
}

function expire(s: State, now: number, v: Voucher, note: string) {
  v.status = "expired";
  v.endedAt = now;
  v.endReason = note;
  addLedger(s, now, { customerId: v.customerId, points: v.points, kind: "returned", voucherCode: v.code, note });
  if (note === "Voucher expired" && v.scenario === "b") track(s, now, "Voucher Expired", "pwa", { lounge_id: v.loungeId, customer_id: v.customerId, voucher_id: v.code, points_returned: v.points });
}

/** Which lounge issued the points behind each voucher, oldest points first. */
export function pointSources(s: State) {
  const lots: Record<string, { loungeId: string; points: number }[]> = {};
  const used: Record<string, Record<string, number>> = {};
  for (const e of [...s.ledger].sort((a, b) => a.at - b.at)) {
    const mine = (lots[e.customerId] ??= []);
    if (e.kind === "returned" && used[e.voucherCode]) {
      mine.unshift(...Object.entries(used[e.voucherCode]).map(([loungeId, points]) => ({ loungeId, points })));
      delete used[e.voucherCode];
    } else if (e.points >= 0) mine.push({ loungeId: e.loungeId, points: e.points });
    else {
      let left = -e.points;
      while (left > 0 && mine.length) {
        const part = Math.min(left, mine[0].points);
        if (e.voucherCode && part) {
          const from = (used[e.voucherCode] ??= {});
          from[mine[0].loungeId] = (from[mine[0].loungeId] ?? 0) + part;
        }
        mine[0].points -= part;
        left -= part;
        if (!mine[0].points) mine.shift();
      }
    }
  }
  return used;
}

/** Monthly settlement: the lounge that issued the points pays the lounge that redeemed them. */
export function settlement(s: State, month: string) {
  const sources = pointSources(s);
  const owed: Record<string, { points: number; amount: number }> = {};
  for (const v of s.vouchers) {
    if (v.status !== "used" || !dayOf(v.usedAt ?? v.validated).startsWith(month)) continue;
    for (const [from, points] of Object.entries(v.origins ?? sources[v.code] ?? {})) {
      if (!from || from === v.loungeId) continue;
      const row = owed[`${from}>${v.loungeId}`] ??= { points: 0, amount: 0 };
      row.points += points;
      row.amount = money(row.amount + points * (v.settlementRate ?? s.settings.settlementRate));
    }
  }
  return Object.entries(owed).map(([key, totals]) => {
    const [from, to] = key.split(">");
    return { from, to, ...totals };
  });
}

/** Copies one discount line from the day's POS report. */
export function addPosDiscount(s: State, input: { loungeId: string; receipt: string; value: number; day: string }) {
  const receipt = input.receipt.trim().toUpperCase();
  if (!receipt) fail("Enter the receipt number.");
  if (!(input.value > 0)) fail("Enter the discount.");
  if (s.posDiscounts.some((p) => p.loungeId === input.loungeId && p.receipt === receipt && p.day === input.day)) fail("That receipt is already listed.");
  s.posDiscounts.push({ ...input, id: `D-${s.nextId++}`, receipt });
}

/** For a line typed in wrong. */
export function removePosDiscount(s: State, id: string) {
  if (!s.posDiscounts.some((p) => p.id === id)) fail("That discount was already removed.");
  s.posDiscounts = s.posDiscounts.filter((p) => p.id !== id);
}

/** Notes why a row doesn't match. An empty note opens it again. */
export function resolveMismatch(s: State, key: string, note: string) {
  if (note.trim()) s.resolved[key] = note.trim();
  else delete s.resolved[key];
}

export function saveRules(s: State, settings: Partial<State["settings"]>, pairs: State["pairs"], loungePairs: State["loungePairs"] = s.loungePairs) {
  Object.assign(s.settings, settings);
  s.pairs = { ...pairs };
  s.loungePairs = { ...loungePairs };
}

/** Corrects the email of someone just registered, and sends the code there. */
export function fixNewEmail(s: State, now: number, customerId: string, input: string) {
  const customer = getCustomer(s, customerId);
  if (customer.verified) fail("This email is already verified.");
  const existing = findByEmail(s, input);
  if (existing && existing.id !== customerId) fail("This email already has an account.");
  customer.email = input.trim().toLowerCase();
  sendCode(s, now, input, "receptionist");
}

/** Compares app redemptions with the POS discount lines for one day. */
export function reconcile(s: State, day: string) {
  const pos = s.posDiscounts.filter((p) => p.day === day);
  const matched = new Set<string>();
  const rows = s.vouchers
    .filter((v) => v.validated && v.status !== "expired" && dayOf(v.usedAt ?? v.validated) === day)
    .map((v) => {
      const hit = v.receipt ? pos.find((p) => !matched.has(p.id) && p.receipt === v.receipt && p.loungeId === v.loungeId) : undefined;
      if (hit) matched.add(hit.id);
      const problem =
        v.status === "awaiting_customer"
          ? "Waiting for customer"
          : v.status === "awaiting_approval"
          ? "Waiting for approval"
          : !v.receipt
            ? "No receipt entered"
            : !hit
              ? "Not in the POS report"
              : hit.value !== v.value
                ? `POS shows ${peso(hit.value)}`
                : "";
      return { validatedBy: v.validatedBy ?? "", key: v.code, code: v.code, loungeId: v.loungeId, customerId: v.customerId, value: v.value, receipt: v.receipt, problem };
    });
  const extra = pos
    .filter((p) => !matched.has(p.id))
    .map((p) => ({ validatedBy: "", key: p.id, code: "", loungeId: p.loungeId, customerId: "", value: p.value, receipt: p.receipt, problem: "POS discount with no voucher" }));
  return [...rows, ...extra].map((r) => ({ ...r, resolved: s.resolved[r.key] ?? "" }));
}

// Customers

const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
/** Philippine mobiles only: the backup reminders go through a local SMS gateway. Empty is fine. */
export function cleanMobile(input = "") {
  if (!input.trim()) return "";
  const [, digits] = /^(?:\+?63|0)?(9\d{9})$/.exec(input.replace(/[\s().-]/g, "")) ?? fail("Enter a mobile number like 0917 555 0101.");
  return `0${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

/** The number a customer can read out when their QR won't scan. */
export const memberNumber = (c: Customer) => `MAD-${String(c.member).padStart(8, "0").replace(/(\d{4})$/, "-$1")}`;

/** The customer changes their own details, or reception does it for them. */
export function saveProfile(s: State, now: number, id: string, input: { name: string; birthday: string; mobile: string; language?: Customer["language"]; marketing?: boolean }, source: "pwa" | "receptionist" = "pwa") {
  const c = getCustomer(s, id);
  const mobile = cleanMobile(input.mobile);
  if (!c.mobile && mobile) track(s, now, "Mobile Number Added", source, { customer_id: id, via: "profile" });
  Object.assign(c, { ...input, name: input.name.trim() || c.name, birthday: input.birthday, mobile });
}

export const findByEmail = (s: State, email: string) => s.customers.find((c) => c.email === email.trim().toLowerCase());

export function searchCustomers(s: State, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const id = q.startsWith("mad:") ? q.slice(4) : "";
  return s.customers.filter((c) => (id ? c.id.toLowerCase() === id : `${c.name} ${c.email} ${c.mobile} ${memberNumber(c)}`.toLowerCase().includes(q)));
}

export function recordMemberQr(s: State, now: number, id: string) {
  const event = s.events.findLast((e) => e.name === "Registration Completed" && e.props.customer_id === id);
  const start = s.events.findLast((e) => e.name === "Registration Started" && e.props.customer_id === id);
  if (!event || !start || event.props.qr_shown_at) return;
  event.props.qr_shown_at = now;
  event.props.seconds_total = (now - start.at) / 1000;
}

export function startRegistration(s: State, now: number, email: string, entry: "counter_qr" | "link" | "receptionist", began = now) {
  if (findByEmail(s, email)) return;
  const source = entry === "receptionist" ? "receptionist" : "pwa";
  const normalized = email.trim().toLowerCase();
  if (s.registration?.email === normalized && s.registration.source === source && now - s.registration.began < 10 * 60_000) return;
  const id = newId(s, "C");
  s.registration = { id, source, email: normalized, began };
  track(s, began, "Registration Started", source, { customer_id: id, entry_point: entry });
}

export function register(s: State, now: number, input: Required2<Customer, "name" | "email" | "verified"> & Partial<Customer>) {
  const email = input.email.trim().toLowerCase();
  if (!validEmail(email)) fail("Enter a valid email.");
  if (!input.name.trim()) fail("Enter a name.");
  const mobile = cleanMobile(input.mobile);
  if (findByEmail(s, email)) fail("This email already has an account.");
  const registration = s.registration?.email === email ? s.registration : undefined;
  const source = registration?.source ?? "pwa";
  const customer: Customer = {
    birthday: "", notes: "", allergy: "", marketing: false, messenger: false, push: false, language: "en", credit: 0,
    ...input, id: registration?.id ?? newId(s, "C"), name: input.name.trim(), email, mobile, joined: now,
    member: Math.max(0, ...s.customers.map((c) => c.member)) + 1,
    ...(registration ? { privacy: { version: "demo-1", at: now, source } } : {}),
    ...(input.verified ? { verifiedAt: now } : {}),
  };
  s.customers.push(customer);
  addLedger(s, now, { customerId: customer.id, points: s.settings.welcomePoints, kind: "welcome", loungeId: s.settings.welcomeSponsor });
  if (registration) delete s.registration;
  track(s, now, "Registration Completed", source, { seconds_total: (now - (registration?.began ?? now)) / 1000, customer_id: customer.id, email_verified: customer.verified, has_birthday: !!customer.birthday, has_mobile: !!customer.mobile, marketing_opt_in: customer.marketing });
  notify(s, now, customer.id, "welcome", { points: String(s.settings.welcomePoints) });
  if (!customer.verified && (s.otp?.email !== email || now - s.otp.sentAt >= CODE.minutes * 60_000)) sendCode(s, now, email, source);
  return customer.id;
}
type Required2<T, K extends keyof T> = { [P in K]: T[P] };

export const CODE = { minutes: 10, resendSeconds: 30, tries: 5 };

/** The code is emailed. Until an email provider is connected, the screen shows it. */
export function sendCode(s: State, now: number, input: string, source: "receptionist" | "pwa" = "pwa", changeFor?: string) {
  const email = input.trim().toLowerCase();
  if (!validEmail(email)) fail("Enter a valid email.");
  const last = s.otp?.email === email ? s.otp : null;
  if (last && now - last.sentAt < CODE.resendSeconds * 1000) fail("Wait a moment before sending another code.");
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
  s.otp = { email, code, source, sentAt: now, firstSentAt: last?.firstSentAt ?? now, tries: 0, sends: (last?.sends ?? 0) + 1, ...(changeFor ? { changeFor } : {}) };
  const customer = findByEmail(s, email);
  const recipient = changeFor ?? customer?.id ?? (s.registration?.email === email ? s.registration.id : newId(s, "guest"));
  send(s, now, recipient, "", changeFor ? "change_email" : "code", { code }, "Email", { email, source });
  track(s, now, "Email Code Sent", source, { customer_id: recipient, attempt_number: s.otp.sends, seconds_since_request: Math.round((now - s.otp.firstSentAt) / 1000) });
}

/** A code already sent to this address still works, so there's no need to wait and send another. */
export function codeWaiting(s: State, now: number, email: string, changeFor?: string) {
  const o = s.otp;
  return !!o && o.email === email.trim().toLowerCase() && o.changeFor === changeFor && now - o.sentAt < CODE.minutes * 60_000 && o.tries < CODE.tries;
}

/** Sends a code to the new address. The old one stays until that code is entered, so a typo can't lock anyone out. */
export function requestEmailChange(s: State, now: number, customerId: string, input: string, source: "receptionist" | "pwa") {
  const email = input.trim().toLowerCase();
  if (!validEmail(email)) fail("Enter a valid email.");
  if (getCustomer(s, customerId).email === email) fail("This is already the email on the account.");
  if (findByEmail(s, email)) fail("This email already has an account.");
  sendCode(s, now, email, source, customerId);
}

/** Returns the outcome instead of refusing, so that wrong tries are counted. */
export function checkCode(s: State, now: number, code: string, atCounter = false): "ok" | "wrong" | "expired" | "locked" {
  const otp = s.otp;
  if (!otp || now - otp.sentAt >= CODE.minutes * 60_000) return "expired";
  if (otp.tries >= CODE.tries) return "locked";
  if (otp.code !== code) {
    otp.tries++;
    return otp.tries >= CODE.tries ? "locked" : "wrong";
  }
  if (otp.changeFor) {
    // Someone may have registered this address while the code was on its way.
    if (findByEmail(s, otp.email)) fail("This email already has an account.");
    const c = getCustomer(s, otp.changeFor);
    const old = c.email;
    const wasVerified = c.verified;
    Object.assign(c, { email: otp.email, verified: true, verifiedAt: now });
    s.otp = null;
    // An address that was never verified may belong to a stranger, so only a verified one is told.
    if (wasVerified) send(s, now, c.id, "", "email_changed", {}, "Email", { email: old });
    else track(s, now, "Email Verified", atCounter ? "receptionist" : "pwa", { customer_id: c.id, seconds_to_verify: Math.round((now - otp.firstSentAt) / 1000), verified_at_counter: atCounter });
    return "ok";
  }
  const customer = findByEmail(s, otp.email);
  if (customer && !customer.verified) {
    customer.verified = true;
    customer.verifiedAt = now;
  }
  track(s, now, "Email Verified", atCounter ? "receptionist" : "pwa", { customer_id: customer?.id ?? s.registration?.id ?? "", seconds_to_verify: Math.round((now - otp.firstSentAt) / 1000), verified_at_counter: atCounter });
  s.otp = null;
  return "ok";
}

// Messages

type Delivery = State["messages"][number];

function deliveryEvent(s: State, now: number, m: Delivery, name: string, props: State["events"][number]["props"] = {}) {
  track(s, now, name, m.source ?? "system", {
    customer_id: m.customerId, booking_id: m.bookingId, message_id: m.id,
    message_type: m.type, channel: m.channel.toLowerCase(), ...props,
  });
}

function send(s: State, now: number, customerId: string, bookingId: string, type: MessageType, vars: Record<string, string>, channel: Channel, extra: Partial<Delivery> = {}) {
  const c = s.customers.find((x) => x.id === customerId);
  const m: Delivery = { id: newId(s, "M"), customerId, bookingId, type, vars, channel, status: "sent", fallback: false,
    waiting: false, read: channel !== "Push", at: now, loungeId: s.bookings.find((b) => b.id === bookingId)?.loungeId,
    ...extra };
  if (channel === "Email") m.email ??= c?.email;
  if (channel === "SMS") {
    const text = messageText(m, c?.language ?? "en", s.wording);
    m.segments = Math.ceil((text.title.length + text.body.length + 1) / 160);
    m.cost = money(m.segments * s.settings.smsCost);
  }
  s.messages.push(m);
  if (!m.inboxOnly) deliveryEvent(s, now, m, "Message Sent", { is_fallback: m.fallback });
  return m;
}

export const pageOptIn = (c: Customer, loungeId: string) => c.messengerPages ? !!c.messengerPages[loungeId] : c.messenger;

export function notify(s: State, now: number, customerId: string, type: MessageType, vars: Record<string, string> = {}, bookingId = "") {
  const c = getCustomer(s, customerId);
  const critical = ["reminder", "rescheduled", "cancelled"].includes(type);
  const page = pageOptIn(c, s.bookings.find((b) => b.id === bookingId)?.loungeId ?? "");
  const deadline = now + 300_000;
  const push = send(s, now, customerId, bookingId, type, vars, "Push", {
    inboxOnly: !c.push, status: c.push ? "sent" : "failed", waiting: critical, deadline,
    fallbackStage: page ? "messenger" : "sms",
  });
  if (!c.push) {
    push.failureReason = "push_off";
    push.failedAt = now;
    deliveryEvent(s, now, push, "Message Failed", { failure_reason: "push_off", next_channel: critical ? page ? "messenger" : c.mobile ? "sms" : "" : "" });
  }
  if (!["earned", "redeemed"].includes(type) && vars.soon !== "yes") send(s, now, customerId, bookingId, type, vars, "Email");
  if (page && (["confirmed", "review"].includes(type) || (critical && !c.push))) {
    push.waiting = false;
    send(s, now, customerId, bookingId, type, vars, "Messenger", { fallback: critical, waiting: critical, deadline, fallbackStage: "sms" });
  }
}

// Preview a provider callback independently of reading the in-app copy.
export function simulateOpen(s: State, now: number, id: string, click = false) {
  const m = find(s.messages, (x) => x.id === id, "Message");
  if (!["delivered", "opened"].includes(m.status)) fail("This message has not arrived.");
  if (m.status !== "opened") {
    m.status = "opened";
    m.openedAt = now;
    deliveryEvent(s, now, m, "Message Opened");
  }
  if (click) m.clickedAt = now;
}

function processDelivery(s: State, now: number, m: Delivery) {
  const c = s.customers.find((x) => x.id === m.customerId);
  if (m.status === "sent" && m.channel === "Email" && (m.email ?? c?.email)?.endsWith("@bounce.example")) {
    m.status = "bounced";
    m.failedAt = now;
    m.failureReason = "hard";
    deliveryEvent(s, now, m, "Message Bounced", { bounce_type: "hard" });
    return true;
  }
  // The demo can simulate unavailable providers without contacting them.
  const unavailable = (m.channel === "Push" && s.previewFailures?.push) || (m.channel === "Messenger" && s.previewFailures?.messenger);
  if (m.status === "sent" && now - m.at >= 2000) {
    if (!unavailable) {
      m.status = "delivered";
      m.deliveredAt = now;
      m.waiting = false;
      deliveryEvent(s, now, m, "Message Delivered", { seconds_to_deliver: (now - m.at) / 1000 });
      return true;
    }
    m.status = "failed";
    m.failedAt = now;
    m.failureReason = "unavailable";
    const next = m.channel === "Push" && c && pageOptIn(c, m.loungeId ?? "") ? "messenger" : c?.mobile ? "sms" : "";
    deliveryEvent(s, now, m, "Message Failed", { failure_reason: m.failureReason, next_channel: m.waiting ? next : "" });
    if (!m.waiting) return true;
  }
  if (!m.waiting || !c || m.status !== "failed") return m.failedAt === now;
  const deadline = m.deadline ?? m.at + 300_000;
  if (m.fallbackStage === "messenger" && pageOptIn(c, m.loungeId ?? "") && now < deadline) {
    m.waiting = false;
    send(s, now, c.id, m.bookingId, m.type, m.vars, "Messenger", { fallback: true, waiting: true, deadline, fallbackStage: "sms" });
    return true;
  }
  if (now < deadline) return m.failedAt === now;
  m.waiting = false;
  if (c.mobile.trim()) send(s, now, c.id, m.bookingId, m.type, m.vars, "SMS", { fallback: true });
  return true;
}

function notifyBooking(s: State, now: number, b: Booking, type: MessageType, extra: Record<string, string> = {}) {
  // This message already gives the time, so a reminder that is due now would only repeat it.
  if (type === "confirmed" || type === "rescheduled") {
    const left = toMs(b.day, startOf(b)) - now;
    b.reminded = left <= DAY;
    b.remindedSoon = left <= 2 * HOUR;
  }
  notify(s, now, b.customerId, type, { service: bookingName(s, b), lounge: getLounge(s, b.loungeId).name, when: `${dateLabel(b.day)}, ${clock(startOf(b))}`, ...extra }, b.id);
}

/** Work a scheduled job will do: release holds, return expired vouchers, send reminders. */
export function sweep(s: State, now: number) {
  let changed = false;
  for (const b of s.bookings) {
    if (b.status === "pending_fee" && b.holdUntil <= now) {
      b.status = "cancelled";
      b.feeStatus = "none";
      b.reason = "Fee not paid in time";
      b.cancelledAt = b.holdUntil;
      track(s, b.holdUntil, "Booking Cancelled", b.source, { ...about(b), cancelled_by: "system", hours_before: hoursBefore(b, b.holdUntil), reason: b.reason });
      changed = true;
    }
    if (b.status === "confirmed" && !(b.reminded && b.remindedSoon)) {
      const left = toMs(b.day, startOf(b)) - now;
      if (left > 0 && left <= 2 * HOUR && !b.remindedSoon) {
        b.reminded = b.remindedSoon = true;
        notifyBooking(s, now, b, "reminder", { soon: "yes" });
        changed = true;
      } else if (left > 0 && left <= DAY && !b.reminded) {
        b.reminded = true;
        notifyBooking(s, now, b, "reminder");
        changed = true;
      }
    }
  }
  for (const m of [...s.messages]) {
    if ((m.waiting || m.status === "sent") && processDelivery(s, now, m)) changed = true;
  }
  for (const c of s.customers) {
    const points = balance(s, c.id);
    if (points <= 0) continue;
    const last = Math.max(
      c.joined,
      ...s.ledger.filter((e) => e.customerId === c.id && e.kind === "earn").map((e) => e.at),
      ...s.bookings.filter((b) => b.customerId === c.id && b.status === "completed").map((b) => toMs(b.day, endOf(b))),
    );
    const ends = new Date(last);
    ends.setUTCMonth(ends.getUTCMonth() + s.settings.expiryMonths);
    if (ends.getTime() <= now) {
      addLedger(s, now, { customerId: c.id, points: -points, kind: "expired" });
      track(s, now, "Points Expired", "system", { customer_id: c.id, points });
      changed = true;
    }
  }
  for (const v of s.vouchers) {
    if (v.status !== "used" && v.status !== "expired" && v.expires <= now) {
      expire(s, v.expires, v, "Voucher expired");
      changed = true;
    }
  }
  return changed;
}

export function openMessage(s: State, now: number, id: string) {
  const m = s.messages.find((x) => x.id === id);
  if (!m || m.read) return;
  // An inbox read is independent of an open reported by the push provider.
  m.read = true;
}

export const serviceImage = (service: Omit<Service, "id">): Picture => service.image ?? ({ lashes: "lashes", nails: "polish", brows: "brow", drip: "vial" } as Record<string, Picture>)[service.kind] ?? "orb";
export const bookingImage = (s: State, b: Booking) => {
  const kinds = b.lines.map((l) => getService(s, l.serviceId).kind);
  return kinds.includes("lashes") && kinds.includes("nails") ? "duo" : serviceImage(getService(s, b.lines[0].serviceId));
};
