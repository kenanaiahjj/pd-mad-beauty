import assert from "node:assert/strict";
import { test } from "node:test";
import * as r from "../src/lib/demo/rules.ts";
import { seed } from "../src/lib/demo/seed.ts";
import { addDays, DAY, HOUR, toMs } from "../src/lib/demo/time.ts";

// Noon in Manila on a Tuesday.
const now = toMs("2026-12-22", 720);
const fresh = () => seed(now);
const later = addDays("2026-12-22", 8);
const nails = [{ serviceId: "mija-gel", staffId: "carla" }];
const bookingInput = { customerId: "bea", picks: nails, day: later, start: 840, together: false, source: "pwa" as const };

test("a voucher can't go on another customer's receipt", () => {
  const s = fresh();
  s.ledger.push({ ...s.ledger.find((e) => e.kind === "earn")!, id: "E-x", customerId: "ana", loungeId: "mija", receipt: "900001" });
  const code = (id: string) => { const v = r.makeVoucher(s, now, id, 50); r.validateVoucher(s, now, v, "mija"); return v; };
  const bea = code("bea");
  assert.throws(() => r.redeemVoucher(s, now, bea, "900001"), /another customer/);
  r.redeemVoucher(s, now, bea, "900002");
  assert.throws(() => r.creditPoints(s, now, { customerId: "ana", loungeId: "mija", receipt: "900002", bill: 500 }), /another customer/);
});

test("a drip can't be cleared after its time", () => {
  const s = fresh();
  const b = s.bookings.find((x) => x.status === "pending_review")!;
  const after = toMs(b.day, r.startOf(b)) + 1;
  assert.throws(() => r.reviewDrip(s, after, b.id, s.staff.find((x) => /Nurse|Doctor/i.test(x.role))!.id, "cleared", ""), /time has passed/);
  assert.ok(r.reviewMissed(b, after));
  assert.equal(b.status, "pending_review");
});

test("moving a visit into the next 24 hours sends one message, not two", () => {
  const s = fresh();
  const id = r.createBooking(s, now, bookingInput);
  const at = toMs(later, 840) - 3 * DAY;
  const day = addDays(later, -2);
  const slot = r.moveSlots(s, at, r.getBooking(s, id), day)[0];
  const soon = toMs(day, slot) - 5 * HOUR;
  r.reschedule(s, soon, id, day, slot, "lounge");
  r.sweep(s, soon);
  const types = () => s.messages.filter((m) => m.bookingId === id && m.at >= soon).map((m) => m.type);
  assert.ok(types().includes("rescheduled"));
  assert.ok(!types().includes("reminder"));
  r.sweep(s, toMs(day, slot) - 2 * HOUR + 1);
  assert.ok(types().includes("reminder"), "the 2 hour reminder still goes out");
});

test("the counter can book any two lounges in one visit, customers only the allowed ones", () => {
  const s = fresh();
  const picks = [{ serviceId: s.services.find((x) => x.kind === "drip" && x.active)!.id, staffId: "" }, ...nails];
  picks[0].staffId = r.staffFor(s, picks[0].serviceId)[0].id;
  const together = r.canRunTogether(s, picks);
  const start = r.openSlots(s, now, later, picks, together, true)[0];
  assert.ok(start > 0);
  const input = { ...bookingInput, picks, start, together, health: undefined };
  assert.throws(() => r.createBooking(s, now, { ...input, source: "pwa" }), /Call us to combine/);
  const id = r.createBooking(s, now, { ...input, source: "receptionist" });
  assert.equal(r.getBooking(s, id).loungeId, "nest");
  // Closing the lounge they come to affects the visit, even though Carla's own lounge is open
  r.getLounge(s, "nest").closures.push({ id: "c", from: later, to: later, reason: "Repairs" });
  r.getBooking(s, id).status = "confirmed";
  assert.ok(r.needsMoving(s, now).some((b) => b.id === id));
});

test("customers can have Mija and Asia's at the same time", () => {
  const s = fresh();
  const picks = [nails[0], { serviceId: "asia-classic", staffId: "rina" }];
  const start = r.openSlots(s, now, later, picks, true)[0];
  const input = { ...bookingInput, picks, start, together: true, health: undefined, source: "pwa" as const };
  assert.throws(() => r.createBooking(s, now, { ...input, together: false }), /Call us to combine/, "lounges only join up side by side");
  assert.ok(!r.canCombine(s, ["mija-classic", "asia-brow"]), "lashes and brows can't run at once");
  assert.ok(!r.canCombine(s, ["mija-gel", "nest-hydration"]), "Lovely Nest isn't allowed yet");
  const b = r.getBooking(s, r.createBooking(s, now, input));
  assert.equal(b.loungeId, "mija", "it happens where the first service is");
  assert.deepEqual(b.lines.map((l) => l.start), [start, start]);
  assert.ok(!r.isFree(s, now, "rina", later, start, 60, 5), "Rina is taken at Asia's too");
  r.saveRules(s, {}, s.pairs, { ...s.loungePairs, [r.pairKey("mija", "asia")]: false });
  assert.throws(() => r.createBooking(s, now, { ...input, start: start + 120 }), /Call us to combine/);
});

test("a customer can't hold two visits at the same time", () => {
  const s = fresh();
  const input = { ...bookingInput, health: undefined, source: "pwa" as const, together: false };
  const id = r.createBooking(s, now, { ...input, picks: nails, start: 840 });
  const lash = [{ serviceId: "asia-classic", staffId: "rina" }];
  assert.ok(r.openSlots(s, now, later, lash, false).includes(840), "Rina is free");
  assert.ok(!r.openSlots(s, now, later, lash, false, false, "bea").includes(840), "but Bea isn't");
  assert.throws(() => r.createBooking(s, now, { ...input, picks: lash, start: 840 }), /already have a visit/);
  const second = r.createBooking(s, now, { ...input, picks: lash, start: 960 });
  assert.throws(() => r.reschedule(s, now, second, later, 840, "customer"), /just taken/);
  r.cancelBooking(s, now, id, "customer");
  r.reschedule(s, now, second, later, 840, "customer");
});

test("a manager's PIN approves a large voucher, with five tries", () => {
  const s = fresh();
  const v = s.vouchers.find((x) => x.status === "awaiting_approval")!;
  assert.equal(r.approveWithPin(s, now, v.code, "8642"), "wrong", "that manager runs another lounge");
  for (let i = 0; i < r.PIN_TRIES - 2; i++) assert.equal(r.approveWithPin(s, now, v.code, "0000"), "wrong");
  assert.equal(r.approveWithPin(s, now, v.code, "0000"), "locked");
  assert.equal(r.approveWithPin(s, now, v.code, "2468"), "locked");
  v.pinTries = 0;
  assert.equal(r.approveWithPin(s, now, v.code, "2468"), "ok");
  assert.equal(v.status, "locked");
  assert.equal(v.approvedBy, s.accounts.find((a) => a.pin === "2468")!.id);
});

test("a correction below zero needs a yes", () => {
  const s = fresh();
  const sale = s.ledger.find((e) => e.kind === "earn" && e.customerId === "bea")!;
  s.ledger.push({ ...sale, id: "V-x", kind: "voucher", points: -r.balance(s, "bea"), receipt: "" });
  assert.throws(() => r.correctSale(s, now, sale.id, sale.receipt, 20, "Typo"), /Confirm it first/);
  r.correctSale(s, now, sale.id, sale.receipt, 20, "Typo", true);
  assert.ok(r.balance(s, "bea") < 0);
});

test("mobile numbers are Philippine and stored one way", () => {
  for (const n of ["09175550101", "+63 917 555 0101", "917-555-0101"]) assert.equal(r.cleanMobile(n), "0917 555 0101");
  assert.equal(r.cleanMobile(" "), "");
  for (const n of ["123", "hello", "0217 555 0101"]) assert.throws(() => r.cleanMobile(n), /mobile number/);
});

test("customers have a number that search finds", () => {
  const s = fresh();
  const bea = r.getCustomer(s, "bea");
  assert.equal(r.memberNumber(bea), "MAD-0000-0001");
  assert.deepEqual(r.searchCustomers(s, "mad-0000-0001").map((c) => c.id), ["bea"]);
  assert.equal(new Set(s.customers.map((c) => c.member)).size, s.customers.length);
});
