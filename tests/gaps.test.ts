import assert from "node:assert/strict";
import { test } from "node:test";
import { withoutAccount } from "../src/lib/demo/accounts.ts";
import { changes } from "../src/lib/demo/log.ts";
import * as r from "../src/lib/demo/rules.ts";
import { seed } from "../src/lib/demo/seed.ts";
import { addDays, toMs, weekday } from "../src/lib/demo/time.ts";

// Noon in Manila on a Tuesday.
const now = toMs("2026-12-22", 720);
const fresh = () => seed(now);
const later = addDays("2026-12-22", 8);
const nails = [{ serviceId: "mija-gel", staffId: "carla" }];
const both = [{ serviceId: "mija-classic", staffId: "joy" }, ...nails];
const book = (s: ReturnType<typeof fresh>, extra: Partial<r.NewBooking> = {}) =>
  r.createBooking(s, now, { customerId: "bea", picks: nails, day: later, start: 840, together: false, source: "pwa", ...extra });
const person = (s: ReturnType<typeof fresh>, id: string) => structuredClone(r.getStaff(s, id));
const logged = (before: ReturnType<typeof fresh>, after: ReturnType<typeof fresh>) => changes(before, after).map((c) => c.text);

test("a visit keeps the price it was booked at", () => {
  const s = fresh();
  const id = book(s);
  r.getService(s, "mija-gel").price = 900;
  assert.equal(r.getBooking(s, id).lines[0].price, 650);
  r.reschedule(s, now, id, later, 900, "customer");
  r.moveVisit(s, now, id, r.getBooking(s, id).lines[0].id, later, 960, "ella");
  assert.equal(r.getBooking(s, id).lines[0].price, 650);
  assert.equal(r.getBooking(s, book(s, { start: 1020 })).lines[0].price, 900);
});

test("closed days take no bookings and flag the visits already there", () => {
  const s = fresh();
  const id = book(s);
  const before = structuredClone(s);
  r.addClosure(s, ["mija"], { from: later, to: addDays(later, 1), reason: "Rizal Day" });
  assert.deepEqual(r.openSlots(s, now, later, nails, false, true), []);
  assert.throws(() => book(s, { customerId: "pat" }), /just taken/);
  assert.deepEqual(r.needsMoving(s, now).map((b) => b.id), [id]);
  assert.equal(r.awayWhy(s, r.getStaff(s, "carla"), later), "Closed");
  assert.ok(logged(before, s).some((x) => x.startsWith("Closed Mija Studio on")));
  const other = r.getBooking(s, id);
  assert.equal(r.dropProblem(s, now, id, other.lines[0].id, later, 960, "carla"), "The lounge is closed that day.");
  r.reschedule(s, now, id, addDays(later, 2), 840, "lounge");
  assert.equal(r.needsMoving(s, now).length, 0);
  r.removeClosure(s, "mija", r.getLounge(s, "mija").closures[0].id);
  assert.ok(r.openSlots(s, now, later, nails, false).length);
});

test("closures need sensible days and a reason", () => {
  const s = fresh();
  const day = { from: later, to: later, reason: "Repairs" };
  assert.throws(() => r.addClosure(s, [], day), /one lounge/);
  assert.throws(() => r.addClosure(s, ["mija"], { ...day, to: s.day }), /before the first/);
  assert.throws(() => r.addClosure(s, ["mija"], { ...day, from: "2026-01-01", to: "2026-01-01" }), /passed/);
  assert.throws(() => r.addClosure(s, ["mija"], { ...day, reason: " " }), /reason/);
});

test("lounge hours can differ by weekday", () => {
  const s = fresh();
  const d = weekday(later);
  const details = r.loungeDetails(r.getLounge(s, "mija"));
  r.saveLounge(s, "mija", { ...details, otherHours: { [d]: { opens: 840, closes: 960 } } });
  assert.deepEqual(r.openSlots(s, now, later, nails, false), [840, 870, 900]);
  assert.ok(r.openSlots(s, now, addDays(later, 1), nails, false).includes(600));
  assert.throws(() => r.saveLounge(s, "mija", { ...details, otherHours: { [d]: { opens: 960, closes: 840 } } }), /after opening time on/);
  r.saveLounge(s, "mija", { ...details, closedDays: [d], otherHours: { [d]: { opens: 840, closes: 960 } } });
  assert.deepEqual(r.getLounge(s, "mija").otherHours, {});
  assert.equal(r.hoursOn(r.getLounge(s, "mija"), later), null);
});

test("saving a lounge keeps its closures and checks the phone number", () => {
  const s = fresh();
  const details = r.loungeDetails(r.getLounge(s, "nest"));
  r.addClosure(s, ["nest"], { from: later, to: later, reason: "Repairs" });
  r.saveLounge(s, "nest", { ...details, address: " 2 Rose Street ", phone: "0917 555 0999" });
  assert.equal(r.getLounge(s, "nest").address, "2 Rose Street");
  assert.equal(r.getLounge(s, "nest").closures.length, 1);
  assert.throws(() => r.saveLounge(s, "nest", { ...details, phone: "123" }), /full phone/);
});

test("a shift and break can differ by weekday", () => {
  const s = fresh();
  r.saveStaff(s, { ...person(s, "carla"), otherShifts: { [weekday(later)]: { starts: 780, ends: 1020, breakStarts: 840, breakEnds: 900 } } });
  assert.deepEqual(r.openSlots(s, now, later, nails, false), [780, 900, 930, 960]);
  assert.throws(() => r.saveStaff(s, { ...person(s, "carla"), otherShifts: { 5: { starts: 900, ends: 800, breakStarts: 0, breakEnds: 0 } } }), /shift must end after it starts on Fri/);
});

test("someone leaving can be booked up to their last day, and their visits are flagged", () => {
  const s = fresh();
  const id = book(s);
  const before = structuredClone(s);
  r.saveStaff(s, { ...person(s, "carla"), lastDay: addDays(later, -1) });
  assert.ok(logged(before, s).some((x) => x.startsWith("Set Carla Diaz's last day")));
  assert.deepEqual(r.openSlots(s, now, later, nails, false), []);
  assert.deepEqual(r.needsMoving(s, now).filter((b) => b.day === later).map((b) => b.id), [id]);
  assert.ok(r.staffFor(s, "mija-gel").some((x) => x.id === "carla"));
  r.getStaff(s, "carla").lastDay = addDays(s.day, -1);
  assert.ok(!r.staffFor(s, "mija-gel").some((x) => x.id === "carla"));
  assert.throws(() => book(s, { customerId: "pat", start: 960 }), /doesn't do this service/);
  s.accounts = s.accounts.filter((a) => a.staffId !== "carla");
  assert.ok(!withoutAccount(s).some((x) => x.id === "carla"));
  r.saveStaff(s, { ...person(s, "carla"), lastDay: undefined });
  assert.ok(r.staffFor(s, "mija-gel").some((x) => x.id === "carla"));
});

test("the lounge can give a visit to someone else at the same time, without a message", () => {
  const s = fresh();
  const id = book(s, { picks: both, together: true });
  const b = r.getBooking(s, id);
  const [lash, nail] = b.lines;
  // Both people are away: each service can still be handed over on its own.
  r.getStaff(s, "joy").datesOff.push(later);
  r.getStaff(s, "carla").lastDay = s.day;
  const sent = s.messages.length;
  assert.equal(r.dropProblem(s, now, id, nail.id, later, nail.start, "ella"), "");
  assert.ok(!r.moveSlots(s, now, b, later, { [nail.id]: "ella" }).includes(840), "the lash stylist is still off");
  r.getStaff(s, "joy").datesOff = [];
  assert.ok(!r.moveSlots(s, now, b, later).includes(840));
  assert.throws(() => r.reschedule(s, now, id, later, 840, "customer", { [nail.id]: "ella" }), /Only the lounge/);
  assert.throws(() => r.reschedule(s, now, id, later, 840, "lounge", { [lash.id]: "ella" }), /doesn't do this/);
  r.reschedule(s, now, id, later, 840, "lounge", { [nail.id]: "ella" });
  assert.equal(r.getBooking(s, id).lines[1].staffId, "ella");
  assert.equal(s.messages.length, sent);
  assert.ok(!r.needsMoving(s, now).some((x) => x.id === id));
});

test("an email changes only after the new address is confirmed", () => {
  const s = fresh();
  assert.throws(() => r.requestEmailChange(s, now, "bea", "mia.tan@example.com", "pwa"), /already has an account/);
  assert.throws(() => r.requestEmailChange(s, now, "bea", "Bea.Santos@example.com", "pwa"), /already the email/);
  r.requestEmailChange(s, now, "bea", "New.Bea@example.com", "pwa");
  assert.equal(r.getCustomer(s, "bea").email, "bea.santos@example.com");
  assert.equal(r.checkCode(s, now, "nope00"), "wrong");
  assert.equal(r.checkCode(s, now, s.otp!.code), "ok");
  assert.equal(r.getCustomer(s, "bea").email, "new.bea@example.com");
  const notice = s.messages.at(-1)!;
  assert.deepEqual([notice.type, notice.email, notice.channel], ["email_changed", "bea.santos@example.com", "Email"]);
});

test("an email change stops if someone registers that address first", () => {
  const s = fresh();
  r.requestEmailChange(s, now, "bea", "taken@example.com", "receptionist");
  r.getCustomer(s, "mia").email = "taken@example.com";
  assert.throws(() => r.checkCode(s, now, s.otp!.code, true), /already has an account/);
  assert.equal(r.getCustomer(s, "bea").email, "bea.santos@example.com");
});

test("correcting an unverified email verifies the customer and tells nobody at the old address", () => {
  const s = fresh();
  const before = structuredClone(s);
  r.requestEmailChange(s, now, "kim", "kim.right@example.com", "receptionist");
  assert.equal(r.checkCode(s, now, s.otp!.code, true), "ok");
  assert.equal(r.getCustomer(s, "kim").verified, true);
  assert.ok(!s.messages.some((m) => m.type === "email_changed"));
  assert.ok(logged(before, s).includes("Changed the email of Kim Bautista"));
});

test("only a doctor changes the health questions, and old answers keep theirs", () => {
  const s = fresh();
  const waiting = s.bookings.find((b) => b.status === "pending_review")!;
  const asked = structuredClone(waiting.health!.asked);
  const draft = s.healthForm.questions;
  assert.throws(() => r.approveHealthForm(s, now, "ana", draft), /Only a doctor/);
  r.approveHealthForm(s, now, "reyes", draft);
  assert.deepEqual([s.healthForm.version, s.healthForm.approvedBy], [1, "Dr. Paolo Reyes"]);
  assert.throws(() => r.approveHealthForm(s, now, "reyes", [{ id: "", en: "Do you faint easily?", fil: "" }]), /English and Filipino/);
  assert.throws(() => r.approveHealthForm(s, now, "reyes", []), /at least one/);
  r.approveHealthForm(s, now, "reyes", [...draft.slice(1), { id: "", en: "Do you faint easily?", fil: "Madali ka bang mahimatay?" }]);
  assert.equal(s.healthForm.version, 2);
  assert.ok(s.healthForm.questions.at(-1)!.id);
  assert.deepEqual(waiting.health!.asked, asked);
});

test("a visit left open on an earlier day can still be closed either way", () => {
  const s = seed(now);
  const b = s.bookings.find((x) => x.day === s.day && x.status === "confirmed")!;
  b.day = "2020-01-01";
  assert.deepEqual(r.leftOpen(s).map((x) => x.id), [b.id]);
  r.checkIn(s, now, b.id);
  assert.equal(b.status, "checked_in");
  const event = s.events.findLast((e) => e.name === "Checked In")!;
  assert.equal(event.props.recorded_later, true);
  assert.equal("minutes_late" in event.props, false);
});

test("a customer can't cancel once the visit's time has come, but the lounge can", () => {
  const s = seed(now);
  const b = s.bookings.find((x) => x.day === s.day && x.status === "confirmed")!;
  b.day = "2020-01-01";
  assert.throws(() => r.cancelBooking(s, now, b.id, "customer"), /time has come/);
  r.cancelBooking(s, now, b.id, "customer", "Called us", "receptionist");
  assert.equal(b.status, "cancelled");
});

test("a visit is ready to pay only when everyone has finished, and a finish can be undone", () => {
  const s = seed(now);
  const b = r.getBooking(s, book(s, { picks: both, together: true }));
  b.status = "checked_in";
  const [first, second] = b.lines;
  r.finishLine(s, b.id, first.id);
  assert.equal(r.readyToPay(b), false);
  r.finishLine(s, b.id, second.id);
  assert.equal(r.readyToPay(b), true);
  const before = structuredClone(s);
  r.undoFinishLine(s, b.id, second.id);
  assert.equal(r.readyToPay(b), false);
  assert.match(logged(before, s).join(), /^Reopened Bea Santos/);
  b.status = "completed";
  assert.throws(() => r.undoFinishLine(s, b.id, first.id), /already closed/);
});

test("a code that still works can be used again, but only for the same purpose", () => {
  const s = seed(now);
  r.sendCode(s, now, "kim@new.com");
  assert.equal(r.codeWaiting(s, now + 5_000, " KIM@new.com "), true);
  assert.equal(r.codeWaiting(s, now + 5_000, "kim@new.com", "kim"), false);
  assert.equal(r.codeWaiting(s, now + r.CODE.minutes * 60_000, "kim@new.com"), false);
});
