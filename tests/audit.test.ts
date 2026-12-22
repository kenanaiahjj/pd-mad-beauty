import assert from "node:assert/strict";
import { test } from "node:test";
import * as r from "../src/lib/demo/rules.ts";
import { daily, daySummary, monthly } from "../src/lib/demo/reports.ts";
import { seed } from "../src/lib/demo/seed.ts";
import { DAY, toMs } from "../src/lib/demo/time.ts";

const now = toMs("2026-12-22", 720);
const day = "2026-12-30";
const picks = [{ serviceId: "mija-classic", staffId: "joy" }];
function paid() {
  const s = seed(now);
  const id = r.createBooking(s, now, { customerId: "nina", source: "pwa", day, start: 840, together: false, picks });
  r.payFee(s, now, id, "GCash");
  return { s, id, b: r.getBooking(s, id) };
}

test("a second partial cash refund reverses only remaining store credit", () => {
  const { s, id, b } = paid();
  r.cancelBooking(s, now, id, "customer");
  const customer = r.getCustomer(s, "nina");
  for (const expected of [100, 0]) {
    r.refund(s, now, id, 100, "Requested cash");
    assert.equal(customer.credit, expected);
    assert.equal(b.creditRemaining, expected);
  }
  assert.equal(r.paidLeft(s, id), 0);
  assert.equal(b.feeStatus, "refunded");
});

test("credit spent on another visit can be refunded only once it comes back", () => {
  for (const by of ["lounge", "customer"] as const) {
    const { s, id, b } = paid();
    r.cancelBooking(s, now, id, "customer");
    const next = r.createBooking(s, now, { customerId: "nina", source: "pwa", day, start: 840, together: false, picks });
    r.payFee(s, now, next, "Store credit");
    assert.throws(() => r.refund(s, now, id, 200, "Already spent"), /used/);
    r.cancelBooking(s, now, next, by);
    assert.equal(r.getCustomer(s, "nina").credit, 200);
    assert.equal(b.creditRemaining, 200);
    assert.deepEqual(r.refund(s, now, id, 200, "Requested cash"), { cash: 200, credit: 0 });
    assert.equal(r.getCustomer(s, "nina").credit, 0);
    assert.deepEqual(s.payments.filter((p) => p.bookingId === id).flatMap((p) => p.refunds.map((x) => x.to)), ["GCash"]);
    assert.throws(() => r.refund(s, now, next, 200, "Twice"));
  }
});

test("a refund says how much returns as money and how much as store credit", () => {
  const { s, id } = paid();
  r.cancelBooking(s, now, id, "customer");
  r.refund(s, now, id, 100, "Part in cash");
  const next = r.createBooking(s, now, { customerId: "nina", source: "pwa", day, start: 840, together: false, picks });
  r.payFee(s, now, next, "Maya");
  assert.deepEqual(r.refund(s, now, next, 200, "Goodwill"), { cash: 100, credit: 100 });
  const types = s.messages.filter((m) => m.bookingId === next).map((m) => m.type);
  assert.ok(types.includes("refund") && types.includes("refund_credit"));
  assert.equal(r.getCustomer(s, "nina").credit, 100);
});

test("a kept fee that is refunded later leaves the forfeited total", () => {
  const { s, id } = paid();
  const late = toMs(day, 800);
  r.cancelBooking(s, late, id, "customer");
  const mija = (month: string) => monthly(s, month).fees[0];
  const before = mija("2026-12").forfeited;
  r.refund(s, late + 1000, id, 50, "Goodwill");
  assert.equal(mija("2026-12").forfeited, before - 50);
  assert.equal(daySummary(s, day, "mija").fees.find((f) => f.name === "Forfeited")!.value, 150);
  // Refunded after the month closed: December stays as it was.
  r.refund(s, toMs("2027-01-05", 600), id, 150, "Goodwill");
  assert.equal(mija("2026-12").forfeited, before - 50);
  assert.equal(mija("2027-01").forfeited, -150);
  assert.equal(mija("2027-01").refunded, 150);
});

test("a corrected sale keeps the rate it was posted with", () => {
  const s = seed(now);
  r.creditPoints(s, now, { customerId: "mia", loungeId: "mija", receipt: "RATE-1", bill: 1200 });
  const sale = s.ledger.at(-1)!;
  const start = r.balance(s, "mia");
  s.settings.pesosPerPoint = 40;
  r.correctSale(s, now, sale.id, "RATE-2", 1200, "Typo");
  assert.equal(r.balance(s, "mia"), start);
  r.correctSale(s, now, sale.id, "RATE-2", 1000, "Wrong total");
  assert.equal(r.balance(s, "mia"), start - 10);
});

test("walk-ins pay no fee by default, except for drips", () => {
  const s = seed(now);
  const book = (serviceId: string, staffId: string, extra: object) => {
    const picks = [{ serviceId, staffId }];
    const id = r.createBooking(s, now, { customerId: "nina", source: "receptionist", via: "walk_in", day, start: r.openSlots(s, now, day, picks, false)[0], together: false, picks, ...extra });
    return r.getBooking(s, id).fee;
  };
  assert.equal(book("mija-gel", "carla", {}), 0);
  assert.equal(book("mija-gel", "carla", { requestFee: true }), 200);
  assert.equal(book("mija-gel", "carla", { via: "phone" }), 200);
  assert.ok(book("nest-hydration", "ana", {}) > 0);
});

test("a voucher used after its sale takes off the extra points", () => {
  for (const basis of ["net", "gross"] as const) {
    const s = seed(now);
    s.settings.pointsBasis = basis;
    const code = r.makeVoucher(s, now, "bea", 100);
    r.validateVoucher(s, now, code, "mija");
    r.creditPoints(s, now, { customerId: "bea", loungeId: "mija", receipt: "ORDER-1", bill: 1200 });
    const after = r.balance(s, "bea");
    assert.equal(r.redeemVoucher(s, now, code, "order-1"), basis === "net" ? -5 : 0);
    assert.equal(r.balance(s, "bea"), after - (basis === "net" ? 5 : 0));
  }
  const s = seed(now);
  const code = r.makeVoucher(s, now, "bea", 100);
  r.validateVoucher(s, now, code, "mija");
  r.creditPoints(s, now, { customerId: "bea", loungeId: "mija", receipt: "ORDER-2", bill: 80 });
  assert.throws(() => r.redeemVoucher(s, now, code, "ORDER-2"), /worth more/);
  assert.equal(r.getVoucher(s, code).status, "locked");
});

test("partial balance drives deductions and each cancellation or absence outcome", () => {
  for (const action of ["late", "early", "lounge", "missed"]) {
    const { s, id, b } = paid();
    r.refund(s, now, id, 50, "Adjustment");
    assert.equal(daily(s, day).lounges[0].toDeduct, 150);
    const time = toMs(day, 840);
    if (action === "missed") r.markNoShow(s, time, id);
    else r.cancelBooking(s, action === "late" ? time - 100 : now, id, action === "lounge" ? "lounge" : "customer");
    assert.equal(r.toDeduct(s, b), 0);
    if (action === "lounge") assert.equal(r.paidLeft(s, id), 0);
    else if (action === "early") assert.equal(b.creditRemaining, 150);
    else assert.equal(b.forfeitedAmount, 150);
  }
});

test("the full line must fit lounge hours on create and move", () => {
  const { s, b } = paid();
  s.lounges[0].closes = 660;
  assert.deepEqual(r.openSlots(s, now, day, picks, false), []);
  assert.deepEqual(r.moveSlots(s, now, b, day), []);
  assert.throws(() => r.createBooking(s, now, { customerId: "bea", source: "pwa", day, start: 600, together: false, picks }));
});

test("locked and approval-pending vouchers expire once even across days", () => {
  for (const threshold of [49, 500]) {
    const s = seed(now);
    s.settings.approvalAbove = threshold;
    const code = r.makeVoucher(s, now, "bea", 50);
    r.validateVoucher(s, now, code, "mija");
    assert.throws(() => r.redeemVoucher(s, now + DAY, code, "R1"));
    r.sweep(s, now + DAY);
    r.sweep(s, now + DAY + 1);
    assert.equal(r.getVoucher(s, code).status, "expired");
    assert.equal(s.ledger.filter(e => e.voucherCode === code && e.kind === "returned").length, 1);
  }
});

test("redemption uses the actual use month, actor and historical rate", () => {
  const s = seed(now);
  const time = toMs("2026-12-31", 1430);
  const code = r.makeVoucher(s, time, "bea", 50);
  r.validateVoucher(s, time, code, "nest");
  r.redeemVoucher(s, time + 900_000, code, "M1");
  const January = r.settlement(s, "2027-01");
  assert.equal(January.reduce((n, row) => n + row.amount, 0), 50);
  assert.equal(r.reconcile(s, "2027-01-01")[0].validatedBy, s.using.desk);
  s.settings.settlementRate = 5;
  assert.deepEqual(r.settlement(s, "2027-01"), January);
  const previous = monthly(s, "2026-11").outstanding;
  r.creditPoints(s, now, { customerId: "bea", loungeId: "mija", receipt: "D1", bill: 1000 });
  assert.equal(monthly(s, "2026-11").outstanding, previous);
});

test("simulated delivery failures cascade to one SMS and preserve its cost", () => {
  const s = seed(now);
  s.previewFailures = { push: true, messenger: true };
  const b = s.bookings.find(x => x.customerId === "bea" && x.status === "confirmed")!;
  const attempts = () => s.messages.filter(m => m.bookingId === b.id && m.type === "cancelled");
  r.cancelBooking(s, now, b.id, "customer");
  assert.deepEqual(attempts().map(m => m.channel), ["Push", "Email"]);
  for (const ms of [2000, 4000, 299999]) r.sweep(s, now + ms);
  assert.deepEqual(attempts().map(m => m.channel), ["Push", "Email", "Messenger"]);
  r.openMessage(s, now + 299999, attempts()[0].id);
  assert.equal(s.events.some(e => e.name === "Message Opened"), false);
  for (const ms of [300000, 305000]) r.sweep(s, now + ms);
  s.settings.smsCost = 5;
  assert.deepEqual(attempts().filter(m => m.channel === "SMS").map(m => m.cost), [0.56]);
});

test("new registrations log code delivery before a profile exists", () => {
  const s = seed(now);
  const email = "new@example.com";
  r.startRegistration(s, now, email, "counter_qr");
  r.sendCode(s, now, email);
  r.sweep(s, now + 3400);
  r.checkCode(s, now + 4000, s.otp!.code);
  const id = r.register(s, now + 5000, { email, name: "New", verified: true });
  r.recordMemberQr(s, now + 6000, id);
  const events = s.events.filter(e => e.props.customer_id === id);
  assert.equal(events.find(e => e.name === "Message Delivered")?.props.seconds_to_deliver, 3.4);
  assert.equal(events.find(e => e.name === "Registration Completed")?.props.seconds_total, 6);
});

test("each payment attempt starts once and keeps its lounge", () => {
  const s = seed(now);
  const b = s.bookings.find(x => x.status === "pending_fee")!;
  r.failPayment(s, now, b.id, "Maya");
  r.payFee(s, now, b.id, "Maya");
  assert.deepEqual(s.events.filter(e => e.name.startsWith("Payment")).map(e => e.name),
    ["Payment Started", "Payment Failed", "Payment Started", "Payment Succeeded"]);
  assert.ok(s.events.filter(e => e.props.booking_id === b.id).every(e => e.props.lounge_id === b.loungeId));
});
