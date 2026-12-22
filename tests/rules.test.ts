import assert from "node:assert/strict";
import { test } from "node:test";
import * as r from "../src/lib/demo/rules.ts";
import { metrics } from "../src/lib/demo/reports.ts";
import { seed } from "../src/lib/demo/seed.ts";
import { addDays, DAY, toMs } from "../src/lib/demo/time.ts";

// Noon in Manila on a Tuesday.
const now = toMs("2026-12-22", 720);
const fresh = () => seed(now);
const later = addDays("2026-12-22", 8);
const both = [{ serviceId: "mija-classic", staffId: "joy" }, { serviceId: "mija-gel", staffId: "carla" }];
const book = (s: ReturnType<typeof fresh>, extra: Partial<r.NewBooking> = {}) =>
  r.createBooking(s, now, { customerId: "bea", picks: both, day: later, start: 840, together: true, source: "pwa", ...extra });
const health = { answers: {}, medicines: "", consent: true, asked: [], version: 1 };

test("sample data has no clashes and no negative balances", () => {
  const s = fresh();
  for (const c of s.customers) assert.ok(r.balance(s, c.id) >= 0, c.id);
  for (const b of s.bookings.filter((x) => x.day >= s.day && r.isUpcoming(x)))
    for (const l of b.lines) assert.ok(r.isFree(s, now, l.staffId, b.day, l.start, l.minutes, 0, b.id), `${b.id} ${l.staffId}`);
});

test("a slot shows only when every chosen staff member is free for the full time", () => {
  const s = fresh();
  assert.ok(r.openSlots(s, now, later, both, true).includes(840));
  book(s, { customerId: "pat", picks: [both[1]], start: 870, together: false });
  assert.ok(!r.openSlots(s, now, later, both, true).includes(840));
  assert.throws(() => book(s), /just taken/);
});

test("breaks, days off and buffers close slots", () => {
  const s = fresh();
  assert.ok(!r.openSlots(s, now, later, [both[0]], false).includes(720));
  s.staff.find((x) => x.id === "joy")!.datesOff.push(later);
  assert.deepEqual(r.openSlots(s, now, later, [both[0]], false), []);
  book(s, { picks: [both[1]], start: 840, together: false });
  assert.ok(!r.openSlots(s, now, later, [both[1]], false).includes(900));
});

test("two staff at once only for allowed pairs", () => {
  const s = fresh();
  book(s);
  assert.equal(r.canRunTogether(s, [{ serviceId: "mija-classic", staffId: "joy" }, { serviceId: "mija-brow", staffId: "ella" }]), false);
  s.pairs[r.pairKey("lashes", "nails")] = false;
  assert.throws(() => book(s, { start: 960 }), /same time/);
});

test("fees: regulars skip, new customers, drips, long services and no-shows pay", () => {
  const s = fresh();
  assert.equal(r.feeFor(s, "bea", ["mija-gel"]).amount, 0);
  assert.equal(r.feeFor(s, "nina", ["mija-gel"]).amount, 200);
  assert.equal(r.feeFor(s, "bea", ["nest-hydration"]).amount, 540);
  assert.equal(r.feeFor(s, "bea", ["asia-volume"]).amount, 540);
  s.bookings.find((b) => b.customerId === "bea")!.status = "no_show";
  assert.equal(r.feeFor(s, "bea", ["mija-gel"]).amount, 200);
});

test("payment confirms the booking and records lounge, booking and amount", () => {
  const s = fresh();
  const id = book(s, { customerId: "nina" });
  assert.equal(r.getBooking(s, id).status, "pending_fee");
  r.payFee(s, now, id, "GCash");
  assert.equal(r.getBooking(s, id).status, "confirmed");
  const p = s.payments.at(-1)!;
  assert.deepEqual([p.loungeId, p.bookingId, p.amount], ["mija", id, 200]);
});

test("an unpaid hold is released after 10 minutes", () => {
  const s = fresh();
  const id = book(s, { customerId: "nina" });
  assert.ok(!r.openSlots(s, now, later, both, true).includes(840));
  const after = now + 10 * 60_000;
  assert.ok(r.openSlots(s, after, later, both, true).includes(840));
  assert.throws(() => r.payFee(s, after, id, "Maya"), /ran out/);
  r.sweep(s, after);
  assert.equal(r.getBooking(s, id).status, "cancelled");
});

test("a drip can't confirm or check in until clinical review clears it", () => {
  const s = fresh();
  const drip = { picks: [{ serviceId: "nest-hydration", staffId: "ana" }], together: false };
  assert.throws(() => book(s, drip), /health form/);
  const id = book(s, { ...drip, health });
  r.payFee(s, now, id, "GCash");
  assert.equal(r.getBooking(s, id).status, "pending_review");
  assert.throws(() => r.checkIn(s, now, id), /clear this drip/);
  assert.throws(() => r.reviewDrip(s, now, id, "joy", "cleared", ""), /nurse or doctor/);
  r.reviewDrip(s, now, id, "ana", "cleared", "");
  assert.equal(r.getBooking(s, id).status, "confirmed");
});

test("a declined drip is refunded in full", () => {
  const s = fresh();
  const id = book(s, { picks: [{ serviceId: "nest-hydration", staffId: "ana" }], together: false, health });
  r.payFee(s, now, id, "GCash");
  r.reviewDrip(s, now, id, "reyes", "declined", "Not suitable");
  const b = r.getBooking(s, id);
  assert.deepEqual([b.status, b.feeStatus, r.paidLeft(s, id)], ["cancelled", "refunded", 0]);
});

test("early cancel gives credit, which pays the next fee; late cancel forfeits", () => {
  const s = fresh();
  const id = book(s, { customerId: "nina" });
  r.payFee(s, now, id, "GCash");
  r.cancelBooking(s, now, id, "customer");
  assert.equal(r.getCustomer(s, "nina").credit, 200);
  const second = book(s, { customerId: "nina" });
  r.payFee(s, now, second, "GCash");
  assert.equal(r.getCustomer(s, "nina").credit, 0);
  assert.equal(s.payments.at(-1)!.method, "Store credit");
  r.cancelBooking(s, toMs(later, 840) - DAY / 2, second, "customer");
  assert.equal(r.getBooking(s, second).feeStatus, "forfeited");
});

test("refunding credit on request takes the credit back", () => {
  const s = fresh();
  const id = book(s, { customerId: "nina" });
  r.payFee(s, now, id, "GCash");
  r.cancelBooking(s, now, id, "customer");
  r.refund(s, now, id, 200, "Asked for GCash");
  assert.equal(r.getCustomer(s, "nina").credit, 0);
  assert.equal(r.getBooking(s, id).feeStatus, "refunded");
  assert.throws(() => r.refund(s, now, id, 1, "Again"), /left to refund/);
});

test("moving a visit moves all its services together", () => {
  const s = fresh();
  const id = book(s);
  r.reschedule(s, now, id, later, 960, "customer");
  assert.deepEqual(r.getBooking(s, id).lines.map((l) => l.start), [960, 960]);
});

test("one receipt can't earn twice, even after a correction", () => {
  const s = fresh();
  const sale = { customerId: "bea", loungeId: "mija", receipt: "r-1", bill: 1850 };
  const before = r.balance(s, "bea");
  assert.equal(r.creditPoints(s, now, sale), 92);
  assert.throws(() => r.creditPoints(s, now, { ...sale, customerId: "pat", receipt: "R-1 " }), /already earned/);
  r.correctSale(s, now, s.ledger.at(-1)!.id, "R-2", 1000, "Wrong total");
  assert.equal(r.balance(s, "bea"), before + 50);
  assert.throws(() => r.creditPoints(s, now, { ...sale, receipt: "R-2" }), /already earned/);
});

test("unverified customers earn but can't redeem", () => {
  const s = fresh();
  r.creditPoints(s, now, { customerId: "kim", loungeId: "mija", receipt: "K1", bill: 4000 });
  assert.equal(r.balance(s, "kim"), 250);
  assert.throws(() => r.makeVoucher(s, now, "kim", 50), /Verify/);
});

test("a voucher works once, needs a receipt, and returns points if it expires", () => {
  const s = fresh();
  const start = r.balance(s, "bea");
  const code = r.makeVoucher(s, now, "bea", 50);
  assert.equal(r.balance(s, "bea"), start - 100);
  r.validateVoucher(s, now, code, "mija");
  assert.throws(() => r.validateVoucher(s, now, code, "asia"), /already locked/);
  assert.throws(() => r.redeemVoucher(s, now, code, " "), /receipt/);
  r.redeemVoucher(s, now, code, "V1");
  assert.throws(() => r.validateVoucher(s, now, code, "mija"), /Already used/);
  r.makeVoucher(s, now, "bea", 50);
  r.sweep(s, now + DAY + 1);
  assert.equal(r.balance(s, "bea"), start - 100 + 200);
});

test("redemptions above the limit wait for a manager", () => {
  const s = fresh();
  assert.throws(() => r.redeemVoucher(s, now, "MB-8RL5MC", "X"), /manager/);
  r.decideVoucher(s, now, "MB-8RL5MC", true);
  r.redeemVoucher(s, now, "MB-8RL5MC", "X");
});

test("reconciliation flags every kind of mismatch", () => {
  const problems = r.reconcile(fresh(), "2026-12-22").map((x) => x.problem).sort();
  assert.deepEqual(problems, ["", "No receipt entered", "Not in the POS report", "POS discount with no voucher", "POS shows ₱100", "Waiting for approval"]);
});

test("a drip booked at the counter waits for the customer's health form", () => {
  const s = fresh();
  const id = book(s, { source: "receptionist", picks: [{ serviceId: "nest-hydration", staffId: "ana" }], together: false });
  r.payFee(s, now, id, "GCash");
  assert.equal(r.getBooking(s, id).status, "pending_review");
  assert.throws(() => r.reviewDrip(s, now, id, "ana", "cleared", ""), /health form/);
  r.submitHealth(s, id, health);
  r.reviewDrip(s, now, id, "ana", "cleared", "");
  assert.equal(r.getBooking(s, id).status, "confirmed");
});

test("email code: resend after 30 s, 5 tries, 10 minutes", () => {
  const s = fresh();
  r.sendCode(s, now, "new@example.com");
  assert.throws(() => r.sendCode(s, now + 29_000, "new@example.com"), /Wait/);
  r.sendCode(s, now + 30_000, "new@example.com");
  const wrong = s.otp!.code === "000000" ? "111111" : "000000";
  assert.deepEqual([1, 2, 3, 4, 5].map(() => r.checkCode(s, now + 31_000, wrong)), ["wrong", "wrong", "wrong", "wrong", "locked"]);
  assert.equal(r.checkCode(s, now + 31_000, s.otp!.code), "locked");
  r.sendCode(s, now + 61_000, "new@example.com");
  assert.equal(r.checkCode(s, now + 62_000 + 600_000, s.otp!.code), "expired");
  r.sendCode(s, now + 700_000, "kim.bautista@example.com");
  assert.equal(r.checkCode(s, now + 701_000, s.otp!.code), "ok");
  assert.equal(r.getCustomer(s, "kim").verified, true);
});

test("SMS is sent only after five minutes without push or Messenger", () => {
  const s = fresh();
  const id = book(s, { customerId: "mia", picks: [both[1]], together: false });
  r.cancelBooking(s, now, id, "lounge");
  const sms = () => s.messages.filter((m) => m.bookingId === id && m.channel === "SMS").length;
  r.sweep(s, now + 4 * 60_000);
  assert.equal(sms(), 0);
  r.sweep(s, now + 5 * 60_000);
  r.sweep(s, now + 6 * 60_000);
  assert.equal(sms(), 1);
});

test("reminders go out 24 hours and 2 hours before, email only for the first", () => {
  const s = fresh();
  const id = book(s, { picks: [both[1]], together: false });
  const sent = (channel: string) => s.messages.filter((m) => m.bookingId === id && m.type === "reminder" && m.channel === channel).length;
  r.sweep(s, toMs(later, 840) - DAY + 1);
  r.sweep(s, toMs(later, 840) - DAY + 2);
  assert.deepEqual([sent("Push"), sent("Email")], [1, 1]);
  r.sweep(s, toMs(later, 840) - 60 * 60_000);
  assert.deepEqual([sent("Push"), sent("Email")], [2, 1]);
});

test("points expire 12 months after the last visit", () => {
  const s = fresh();
  r.sweep(s, now + 300 * DAY);
  assert.ok(r.balance(s, "pat") > 0);
  r.sweep(s, now + 370 * DAY);
  assert.equal(r.balance(s, "pat"), 0);
});

test("a manual discount needs the customer's code and a manager", () => {
  const s = fresh();
  const code = r.requestDiscount(s, now, "bea", 60, "mija");
  assert.throws(() => r.confirmDiscount(s, now, code, "0000"), /doesn't match/);
  assert.throws(() => r.redeemVoucher(s, now, code, "X1"), /./);
  r.confirmDiscount(s, now, code, r.getVoucher(s, code).confirmCode);
  assert.throws(() => r.redeemVoucher(s, now, code, "X1"), /manager/);
  r.decideVoucher(s, now, code, true);
  r.redeemVoucher(s, now, code, "X1");
});

test("the lounge that issued the points pays the lounge that redeemed them", () => {
  const s = fresh();
  s.ledger = s.ledger.filter((e) => e.customerId !== "bea");
  s.vouchers = [];
  r.creditPoints(s, now, { customerId: "bea", loungeId: "mija", receipt: "S1", bill: 4000 });
  const code = r.makeVoucher(s, now + 1, "bea", 50);
  r.validateVoucher(s, now + 2, code, "asia");
  r.redeemVoucher(s, now + 3, code, "S2");
  assert.deepEqual(r.settlement(s, "2026-12"), [{ from: "mija", to: "asia", points: 100, amount: 50 }]);
});

test("payments and bookings are tracked with the brief's event names", () => {
  const s = fresh();
  r.payFee(s, now, book(s, { customerId: "nina" }), "GCash");
  const names = s.events.map((e) => e.name);
  for (const name of ["Booking Created", "Payment Started", "Payment Succeeded", "Message Sent"]) assert.ok(names.includes(name), name);
  assert.ok(s.events.every((e) => "customer_id" in e.props && "lounge_id" in e.props && "utm_source" in e.props));
});

test("an email that bounces is recorded, and never counts as delivered", () => {
  const s = fresh();
  const id = r.register(s, now, { name: "Wrong Address", email: "wrong@bounce.example", verified: false });
  r.sweep(s, now + 5000);
  assert.equal(s.messages.find((m) => m.customerId === id && m.channel === "Email")?.status, "bounced");
  assert.ok(s.events.some((e) => e.name === "Message Bounced" && e.props.bounce_type === "hard"));
});

test("the verification rate counts only emails verified within 7 days", () => {
  const s = fresh();
  Object.assign(s, { customers: [], bookings: [], messages: [], vouchers: [], ledger: [] });
  for (const [name, days] of [["Soon", 1], ["Late", 8]] as const) {
    const email = `${name}@example.com`;
    r.register(s, now, { name, email, verified: false });
    r.sendCode(s, now + days * DAY, email);
    assert.equal(r.checkCode(s, now + days * DAY, s.otp!.code), "ok");
  }
  assert.equal(metrics(s, now + 9 * DAY).find(([name]) => name.startsWith("Emails verified"))?.[1], "50%");
});

test("the next open time is the earliest anyone who does the service can start", () => {
  const s = fresh();
  for (const service of s.services.filter((x) => x.active)) {
    const first = r.firstOpenFor(s, now, service.id);
    assert.ok(first, service.id);
    const open = (day: string) => r.staffFor(s, service.id).flatMap((x) => r.openSlots(s, now, day, [{ serviceId: service.id, staffId: x.id }], false));
    assert.equal(Math.min(...open(first.day)), first.start);
    for (let d = s.day; d < first.day; d = addDays(d, 1)) assert.deepEqual(open(d), []);
  }
  for (const x of r.staffFor(s, "mija-classic")) x.daysOff = [0, 1, 2, 3, 4, 5, 6];
  assert.equal(r.firstOpenFor(s, now, "mija-classic"), null);
});

test("dragging a visit keeps its services together and checks everyone's time", () => {
  const s = fresh();
  const id = book(s);
  const b = r.getBooking(s, id);
  b.status = "confirmed";
  const [lash, gel] = b.lines;
  const sent = s.messages.length;
  r.moveVisit(s, now, id, gel.id, later, 900, "carla");
  assert.deepEqual(b.lines.map((l) => l.start), [900, 900]);
  assert.ok(s.messages.length > sent);
  assert.match(r.dropProblem(s, now, id, lash.id, later, 900, "rina"), /works at/);
  assert.match(r.dropProblem(s, now, id, lash.id, later, 900, "carla"), /doesn't do/);
  assert.match(r.dropProblem(s, now, id, lash.id, "2026-12-22", 600, "joy"), /passed/);
  b.status = "pending_fee";
  assert.match(r.dropProblem(s, now, id, lash.id, later, 930, "joy"), /fee/);
});

test("changing only the staff member sends no message", () => {
  const s = fresh();
  const id = book(s, { picks: [both[1]], together: false });
  const b = r.getBooking(s, id);
  b.status = "confirmed";
  const other = r.staffFor(s, "mija-gel").find((x) => x.id !== "carla" && r.isFree(s, now, x.id, later, 840, 60, 5))!;
  const sent = s.messages.length;
  r.moveVisit(s, now, id, b.lines[0].id, later, 840, other.id);
  assert.equal(b.lines[0].staffId, other.id);
  assert.equal(s.messages.length, sent);
});

test("a check-in or no-show tapped by mistake can be undone", () => {
  const s = fresh();
  const b = s.bookings.find((x) => x.day === s.day && x.status === "confirmed")!;
  const events = s.events.length;
  r.checkIn(s, now, b.id);
  r.undoCheckIn(s, b.id, now);
  assert.equal(b.status, "confirmed");
  b.feeStatus = "paid";
  r.markNoShow(s, toMs(s.day, 1200), b.id);
  assert.equal(b.feeStatus, "forfeited");
  r.undoNoShow(s, b.id, toMs(s.day, 1201));
  assert.deepEqual(s.reversedEvents?.map((event) => event.name), ["Checked In", "No Show Recorded"]);
  assert.equal(b.feeStatus, "paid");
  assert.equal(s.events.length, events);
});
