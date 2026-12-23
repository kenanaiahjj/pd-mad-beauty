// Who works in the app, what each role may open, and which lounges they see.
// The screens don't enforce this yet: that needs real sign-in, on the server.
import { getStaff, hasLeft, RuleError } from "./rules.ts";
import { DAY } from "./time.ts";
import type { Account, Role, State } from "./types.ts";

export const INVITE_DAYS = 7;

export const ROLES: Record<Role, { label: string; summary: string }> = {
  admin: { label: "Group admin", summary: "Runs every lounge and decides who has access." },
  manager: { label: "Lounge manager", summary: "Services, schedules, fee rules, refunds, approvals and reports." },
  reception: { label: "Receptionist", summary: "Bookings, check-in, points and vouchers at the counter." },
  staff: { label: "Staff", summary: "Their own schedule and customers." },
  clinical: { label: "Nurse or doctor", summary: "Their own schedule, plus health answers for drips." },
};
export const ROLE_IDS = Object.keys(ROLES) as Role[];

type Reach = "All lounges" | "Their lounges" | "Their visits" | "No";
/** From the brief: only clinical staff see health answers, and only managers correct receipts or refund. The rest is our proposal. */
export const ACCESS: { area: string; by: Record<Role, Reach> }[] = [
  { area: "Calendar and bookings", by: { admin: "All lounges", manager: "Their lounges", reception: "Their lounges", staff: "Their visits", clinical: "Their visits" } },
  { area: "Customer card, notes and allergies", by: { admin: "All lounges", manager: "Their lounges", reception: "Their lounges", staff: "Their visits", clinical: "Their visits" } },
  { area: "Health answers", by: { admin: "No", manager: "No", reception: "No", staff: "No", clinical: "Their lounges" } },
  { area: "Points and vouchers", by: { admin: "All lounges", manager: "Their lounges", reception: "Their lounges", staff: "No", clinical: "No" } },
  { area: "Approve large vouchers", by: { admin: "All lounges", manager: "Their lounges", reception: "No", staff: "No", clinical: "No" } },
  { area: "Correct receipts and refund fees", by: { admin: "All lounges", manager: "Their lounges", reception: "No", staff: "No", clinical: "No" } },
  { area: "Services, schedules and rules", by: { admin: "All lounges", manager: "Their lounges", reception: "No", staff: "No", clinical: "No" } },
  { area: "Reports", by: { admin: "All lounges", manager: "Their lounges", reception: "No", staff: "No", clinical: "No" } },
  { area: "Team access and activity log", by: { admin: "All lounges", manager: "No", reception: "No", staff: "No", clinical: "No" } },
];

/** Staff and clinical accounts belong to one person on the schedule. */
export const needsStaff = (role: Role) => role === "staff" || role === "clinical";
export const fitsRole = (s: State, staffId: string, role: Role) => {
  const clinical = ["Nurse", "Doctor"].includes(getStaff(s, staffId).role);
  return role === "clinical" ? clinical : role === "staff" && !clinical;
};
export const loungesOf = (s: State, a: Pick<Account, "role" | "loungeIds">) => (a.role === "admin" ? s.lounges.map((l) => l.id) : a.loungeIds);
export const inviteOver = (a: Account, now: number) => a.status === "invited" && a.invited + INVITE_DAYS * DAY <= now;
export const withoutAccount = (s: State) => s.staff.filter((x) => !hasLeft(x, s.day) && !s.accounts.some((a) => a.staffId === x.id));

const fail = (message: string): never => { throw new RuleError(message); };
const getAccount = (s: State, id: string) => s.accounts.find((a) => a.id === id) ?? fail("Account not found.");

/** There must always be a working group admin, or nobody could give access back. */
function keepAnAdmin(s: State, without: string) {
  if (!s.accounts.some((a) => a.id !== without && a.role === "admin" && a.status === "active")) fail("There has to be at least one active group admin.");
}

export type AccountInput = Pick<Account, "name" | "email" | "role" | "loungeIds" | "staffId">;

/** Invites a new person, or changes an existing account when `id` is given. */
export function saveAccount(s: State, now: number, id: string, input: AccountInput) {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name) fail("Enter a name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Enter a valid email address.");
  if (s.accounts.some((a) => a.id !== id && a.email === email)) fail("Someone already uses that email.");
  const staffId = needsStaff(input.role) ? input.staffId : "";
  if (needsStaff(input.role)) {
    if (!staffId) fail("Choose who this is on the schedule.");
    if (!fitsRole(s, staffId, input.role)) fail(input.role === "clinical" ? "Only a nurse or doctor can have this role." : "Nurses and doctors need the clinical role.");
    if (s.accounts.some((a) => a.id !== id && a.staffId === staffId)) fail(`${getStaff(s, staffId).name} already has an account.`);
  }
  const loungeIds = input.role === "admin" ? [] : staffId ? [getStaff(s, staffId).loungeId] : input.loungeIds;
  if (input.role !== "admin" && !loungeIds.length) fail("Choose at least one lounge.");
  const clean = { name, email, role: input.role, staffId, loungeIds };
  if (!id) {
    s.accounts.push({ ...clean, id: `A-${s.nextId++}`, status: "invited", invited: now, seen: 0 });
    return;
  }
  const account = getAccount(s, id);
  if (account.role === "admin" && input.role !== "admin" && account.status === "active") keepAnAdmin(s, id);
  Object.assign(account, clean);
}

export function resendInvite(s: State, now: number, id: string) {
  const a = getAccount(s, id);
  if (a.status !== "invited") fail("This person has already joined.");
  a.invited = now;
}

/** Takes back an invite nobody has used. */
export function cancelInvite(s: State, id: string) {
  if (getAccount(s, id).seen) fail("This person has already joined. Turn off their access instead.");
  s.accounts = s.accounts.filter((a) => a.id !== id);
}

/** Turning access off keeps the person's name in the activity log. */
export function setAccess(s: State, now: number, id: string, on: boolean, by: string) {
  const a = getAccount(s, id);
  if (on) {
    a.status = a.seen ? "active" : "invited";
    if (!a.seen) a.invited = now;
    return;
  }
  if (a.id === by) fail("You can't turn off your own access.");
  if (a.role === "admin" && a.status === "active") keepAnAdmin(s, id);
  a.status = "off";
}
