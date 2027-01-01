// What the lounges sell and say: services, their types, message wording, and taking things away again.
// Each function is one change a person makes, with plain input and a RuleError when it isn't allowed,
// so each can become one request when there is a server. Screens never edit the state themselves.
import { TEXT } from "./messages.ts";
import { getCustomer, getLounge, getService, getStaff, hasLeft, isUpcoming, pairKey, RuleError, staffFor } from "./rules.ts";
import type { Kind, Lounge, MessageType, MessageWords, Service, ServiceKind, State } from "./types.ts";

const fail = (message: string): never => { throw new RuleError(message); };
const taken = (list: { id: string; name: string }[], id: string, name: string) => list.some((x) => x.id !== id && x.name.toLowerCase() === name.toLowerCase());

// Services

/** On the menu, or hidden from it for now. */
export const onMenu = (s: State, loungeId?: string) => s.services.filter((x) => !x.removed && (!loungeId || x.loungeId === loungeId));
/** What customers can choose. A service nobody does would only look fully booked. */
export const isOffered = (s: State, x: Service) => x.active && staffFor(s, x.id).length > 0;
/** Drips need someone who can clear them. */
export const canDrip = (s: State, loungeId: string) => s.staff.some((x) => x.loungeId === loungeId && ["Nurse", "Doctor"].includes(x.role) && !hasLeft(x, s.day));

/** The longest description. More would push the next service off a phone's screen. */
export const ABOUT_MAX = 90;
export type ServiceInput = Omit<Service, "id" | "removed">;

/** Adds a service, or changes one when `id` is given. Visits already booked keep their price and length. */
export function saveService(s: State, id: string, input: ServiceInput) {
  const name = input.name.trim();
  if (!name) fail("Enter a name.");
  if (taken(onMenu(s, input.loungeId), id, name)) fail("This lounge already has a service with that name.");
  if (!s.kinds.some((k) => k.id === input.kind)) fail("Choose a type.");
  if (!(input.price > 0)) fail("Enter a price above zero.");
  if (!Number.isInteger(input.minutes) || input.minutes < 5) fail("A service takes at least 5 minutes.");
  if (!Number.isInteger(input.buffer) || input.buffer < 0) fail("Enter the buffer in whole minutes.");
  if (input.kind === "drip" && !canDrip(s, input.loungeId)) fail("Drips need a nurse or doctor at the lounge.");
  if (input.kind === "drip" && input.feeRule === "never") fail("Drips always need a reservation fee.");
  const [about, aboutFil] = [(input.about ?? "").trim(), (input.aboutFil ?? "").trim()];
  if (!about !== !aboutFil) fail("Write the description in English and Filipino.");
  if (Math.max(about.length, aboutFil.length) > ABOUT_MAX) fail(`Keep the description to ${ABOUT_MAX} characters.`);
  const clean: ServiceInput = { ...input, name, about, aboutFil };
  if (!about) { delete clean.about; delete clean.aboutFil; }
  if (!id) {
    const added = `${input.loungeId}-${s.nextId++}`;
    s.services.push({ ...clean, id: added });
    return added;
  }
  const service = getService(s, id);
  if ((service.kind === "drip") !== (input.kind === "drip") && s.bookings.some((b) => isUpcoming(b) && b.lines.some((l) => l.serviceId === id))) fail("People have booked this already, so it can't change to or from a drip.");
  if (!about) { delete service.about; delete service.aboutFil; }
  Object.assign(service, clean);
  return id;
}

/** A lounge's menu the way customers read it: by type, then in the lounge's own order. */
export function menuOf(s: State, loungeId: string) {
  const type = (x: Service) => s.kinds.findIndex((k) => k.id === x.kind);
  return onMenu(s, loungeId).sort((a, b) => type(a) - type(b));
}

/** The list in the order of `ids`. Refuses when something was added or removed in the meantime. */
function inOrder<T extends { id: string }>(list: T[], ids: string[]) {
  const sorted = [...new Set(ids)].flatMap((id) => list.find((x) => x.id === id) ?? []);
  if (sorted.length !== list.length || ids.length !== list.length) fail("The list has changed. Close this and try again.");
  return sorted;
}

/** Sets the order of everything on one lounge's menu. */
export function saveServiceOrder(s: State, loungeId: string, ids: string[]) {
  const sorted = inOrder(onMenu(s, loungeId), ids);
  s.services = [...s.services.filter((x) => !sorted.includes(x)), ...sorted];
}

/** Sets the order of the types, which is also how each lounge's menu is grouped. */
export function saveKindOrder(s: State, ids: string[]) {
  s.kinds = inOrder(s.kinds, ids);
}

/** Puts a service on its lounge's booking banner in place of the last one, or takes it down. */
export function featureService(s: State, id: string, on: boolean) {
  const lounge = getLounge(s, getService(s, id).loungeId);
  if (on) lounge.featured = id;
  else if (lounge.featured === id) lounge.featured = "";
}

/** What the booking banner shows. Nothing while the service can't be booked. */
export const bannerOf = (s: State, lounge: Lounge) => s.services.find((x) => x.id === lounge.featured && isOffered(s, x));

/** Takes a service off the menu for good. Booked visits still happen, and past ones keep its name. */
export function removeService(s: State, now: number, id: string) {
  Object.assign(getService(s, id), { active: false, removed: now });
}

export function restoreService(s: State, id: string, active: boolean) {
  const service = getService(s, id);
  delete service.removed;
  service.active = active;
}

// Types

export const getKind = (s: State, id: Kind): ServiceKind => s.kinds.find((k) => k.id === id) ?? { id, name: "Other", fil: "Iba pa", tip: "", tipFil: "" };
export const kindName = (s: State, id: Kind) => getKind(s, id).name;

/** Adds a type, or changes one when `id` is given. */
export function saveKind(s: State, input: ServiceKind) {
  const clean = { ...input, name: input.name.trim(), fil: input.fil.trim(), tip: input.tip.trim(), tipFil: input.tipFil.trim() };
  if (!clean.name || !clean.fil) fail("Enter the name in English and Filipino.");
  if (taken(s.kinds, input.id, clean.name)) fail("There is already a type with that name.");
  if (!clean.tip !== !clean.tipFil) fail("Write the tip in English and Filipino.");
  const i = s.kinds.findIndex((k) => k.id === input.id);
  if (i >= 0) { s.kinds[i] = clean; return input.id; }
  const id = `kind-${s.nextId++}`;
  s.kinds.push({ ...clean, id });
  return id;
}

/** Why a type has to stay, or "" if it can go. */
export function kindInUse(s: State, id: Kind) {
  if (id === "drip") return "Drips carry the health check, so this type stays.";
  const used = onMenu(s).filter((x) => x.kind === id).length;
  if (used) return `${used} ${used === 1 ? "service uses" : "services use"} this type. Change or remove ${used === 1 ? "it" : "them"} first.`;
  const only = s.staff.find((x) => !hasLeft(x, s.day) && x.kinds.length === 1 && x.kinds[0] === id);
  return only ? `${only.name} does only this. Change what they do first.` : "";
}

export function removeKind(s: State, id: Kind) {
  const why = kindInUse(s, id);
  if (why) fail(why);
  for (const k of s.kinds) delete s.pairs[pairKey(k.id, id)];
  s.kinds = s.kinds.filter((k) => k.id !== id);
  for (const x of s.staff) x.kinds = x.kinds.filter((k) => k !== id);
}

// People and lounges added by mistake

/** Why someone can't be deleted, or "" if they can. With visits, a last day is the way out. */
export function staffInUse(s: State, id: string) {
  if (s.bookings.some((b) => b.lines.some((l) => l.staffId === id))) return "They have visits. Set their last day instead.";
  if (s.accounts.some((a) => a.staffId === id)) return "They have an account. A superadmin has to remove it first.";
  return "";
}
export function removeStaff(s: State, id: string) {
  getStaff(s, id);
  const why = staffInUse(s, id);
  if (why) fail(why);
  s.staff = s.staff.filter((x) => x.id !== id);
}

/** Why a lounge can't be deleted, or "" if it can. */
export function loungeInUse(s: State, id: string) {
  const at = (list: { loungeId: string }[]) => list.some((x) => x.loungeId === id);
  if (at(s.bookings) || at(s.payments) || at(s.ledger) || at(s.vouchers) || at(s.posDiscounts)) return "This lounge has visits or sales.";
  if (onMenu(s, id).length || at(s.staff.filter((x) => !hasLeft(x, s.day)))) return "Remove its services and staff first.";
  if (s.accounts.some((a) => a.loungeIds.includes(id))) return "Someone's account uses this lounge.";
  return s.settings.welcomeSponsor === id ? "This lounge pays for welcome points." : "";
}
export function removeLounge(s: State, id: string) {
  const why = loungeInUse(s, id);
  if (why) fail(why);
  for (const l of s.lounges) delete s.loungePairs[pairKey(l.id, id)];
  s.lounges = s.lounges.filter((l) => l.id !== id);
}

// Customers

export function saveNotes(s: State, id: string, input: { notes: string; allergy: string }) {
  Object.assign(getCustomer(s, id), { notes: input.notes.trim(), allergy: input.allergy.trim() });
}

/** Someone with visits, sales or money has a history the lounges must keep. */
export const customerInUse = (s: State, id: string) =>
  [s.bookings, s.payments, s.vouchers, s.ledger.filter((e) => e.kind !== "welcome")].some((list) => (list as { customerId: string }[]).some((x) => x.customerId === id));

/** Deletes a double or mistaken registration, with its welcome points and messages. */
export function removeCustomer(s: State, id: string) {
  getCustomer(s, id);
  if (customerInUse(s, id)) fail("They have visits or points, so their record stays.");
  s.customers = s.customers.filter((c) => c.id !== id);
  s.ledger = s.ledger.filter((e) => e.customerId !== id);
  s.messages = s.messages.filter((m) => m.customerId !== id);
  if (s.customerId === id) s.customerId = "";
}

// Messages

/** The {words} a message can use. */
export const wordsIn = (type: MessageType) => [...new Set(Object.values(TEXT[type]).flatMap((t) => [...`${t.title} ${t.body}`.matchAll(/\{(\w+)\}/g)].map((m) => m[1])))];

/** Rewords a message, or goes back to ours with null. */
export function saveWording(s: State, type: MessageType, input: MessageWords | null) {
  if (!input) return void delete s.wording[type];
  const known = wordsIn(type);
  const clean = Object.fromEntries((["en", "fil"] as const).map((lang) => {
    const title = input[lang].title.trim();
    const body = input[lang].body.trim();
    if (!title || !body) fail("Write the title and message in English and Filipino.");
    const odd = [...`${title} ${body}`.matchAll(/\{([^}]*)\}/g)].find((m) => !known.includes(m[1]));
    if (odd) fail(`This message can't fill in ${odd[0]}.`);
    if (known.includes("code") && !`${title} ${body}`.includes("{code}")) fail("Keep {code} in the message, or nobody can sign in.");
    return [lang, { title, body }];
  })) as MessageWords;
  if (JSON.stringify(clean) === JSON.stringify(TEXT[type])) delete s.wording[type];
  else s.wording[type] = clean;
}
