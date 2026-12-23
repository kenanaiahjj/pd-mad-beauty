import assert from "node:assert/strict";
import { test } from "node:test";
import * as c from "../src/lib/demo/catalog.ts";
import { changes } from "../src/lib/demo/log.ts";
import { messageText } from "../src/lib/demo/messages.ts";
import * as r from "../src/lib/demo/rules.ts";
import { seed } from "../src/lib/demo/seed.ts";
import { addDays, toMs } from "../src/lib/demo/time.ts";

// Noon in Manila on a Tuesday.
const now = toMs("2026-12-22", 720);
const fresh = () => seed(now);
type S = ReturnType<typeof fresh>;
const later = addDays("2026-12-22", 8);
const service = (s: S, id: string) => { const copy: Partial<ReturnType<typeof r.getService>> = structuredClone(r.getService(s, id)); delete copy.id; return copy as c.ServiceInput; };
const book = (s: S, picks = [{ serviceId: "mija-gel", staffId: "carla" }], start = 840) =>
  r.createBooking(s, now, { customerId: "bea", picks, day: later, start, together: false, source: "pwa" });
const logged = (before: S, after: S) => changes(before, after).map((x) => x.text);

test("a service can be added, changed and refused", () => {
  const s = fresh();
  const id = c.saveService(s, "", { ...service(s, "mija-gel"), name: " Chrome nails " });
  assert.equal(r.getService(s, id).name, "Chrome nails");
  assert.ok(c.isOffered(s, r.getService(s, id)));
  assert.throws(() => c.saveService(s, "", { ...service(s, "mija-gel"), name: "gel manicure" }), /already has/);
  assert.throws(() => c.saveService(s, id, { ...service(s, id), price: 0 }), /price/);
  assert.throws(() => c.saveService(s, id, { ...service(s, id), kind: "drip" }), /nurse or doctor/);
});

test("removing a service leaves the visits that used it", () => {
  const s = fresh();
  const id = book(s);
  const before = structuredClone(s);
  c.removeService(s, now, "mija-gel");
  assert.equal(r.bookingName(s, r.getBooking(s, id)), "Gel manicure");
  assert.ok(!c.onMenu(s).some((x) => x.id === "mija-gel"));
  assert.throws(() => book(s, undefined, 960), /not offered/);
  assert.deepEqual(logged(before, s), ["Removed the service Gel manicure"]);
  // Its name is free again, and it can come back
  c.restoreService(s, "mija-gel", true);
  assert.ok(c.isOffered(s, r.getService(s, "mija-gel")));
});

test("a new type works from the menu to the booking, and goes only when unused", () => {
  const s = fresh();
  const kind = c.saveKind(s, { id: "", name: "Facials", fil: "Facial", tip: "", tipFil: "" });
  const id = c.saveService(s, "", { ...service(s, "mija-gel"), name: "Glow facial", kind, image: undefined });
  assert.equal(r.serviceImage(r.getService(s, id)), "orb");
  assert.ok(!c.isOffered(s, r.getService(s, id)), "nobody does it yet");
  r.saveStaff(s, { ...r.getStaff(s, "carla"), kinds: ["nails", kind] });
  assert.ok(c.isOffered(s, r.getService(s, id)));
  assert.ok(book(s, [{ serviceId: id, staffId: "carla" }]));
  assert.throws(() => c.removeKind(s, kind), /1 service uses/);
  c.removeService(s, now, id);
  c.removeKind(s, kind);
  assert.deepEqual(r.getStaff(s, "carla").kinds, ["nails"]);
  assert.throws(() => c.removeKind(s, "drip"), /health check/);
  assert.throws(() => c.saveKind(s, { id: "", name: "Hair", fil: "Buhok", tip: "Wash it.", tipFil: "" }), /Filipino/);
});

test("only unused staff, lounges and customers can be deleted", () => {
  const s = fresh();
  book(s);
  assert.throws(() => c.removeStaff(s, "carla"), /last day/);
  r.saveStaff(s, { ...r.getStaff(s, "carla"), id: "", name: "Typo" });
  c.removeStaff(s, s.staff.at(-1)!.id);
  assert.ok(!s.staff.some((x) => x.name === "Typo"));

  assert.throws(() => c.removeLounge(s, "mija"), /visits or sales/);
  r.saveLounge(s, "", { ...r.loungeDetails(r.getLounge(s, "mija")), name: "Fourth", short: "4th" });
  const before = structuredClone(s);
  c.removeLounge(s, s.lounges[3].id);
  assert.deepEqual(logged(before, s), ["Removed the lounge Fourth"]);

  assert.throws(() => c.removeCustomer(s, "bea"), /record stays/);
  const id = r.register(s, now, { name: "Double", email: "double@example.com", verified: false });
  c.removeCustomer(s, id);
  assert.ok(!s.customers.some((x) => x.id === id) && !s.ledger.some((e) => e.customerId === id));
});

test("a closure can be changed", () => {
  const s = fresh();
  r.addClosure(s, ["mija"], { from: later, to: later, reason: "Holiday" });
  const [{ id }] = s.lounges[0].closures;
  r.saveClosure(s, "mija", id, { from: later, to: addDays(later, 1), reason: "Repairs" });
  assert.deepEqual(s.lounges[0].closures.map((x) => [x.to, x.reason]), [[addDays(later, 1), "Repairs"]]);
});

test("reworded messages reach customers, and can't lose the sign-in code", () => {
  const s = fresh();
  const words = { en: { title: "Hi", body: "{points} points for you." }, fil: { title: "Uy", body: "{points} points para sa iyo." } };
  c.saveWording(s, "welcome", words);
  assert.equal(messageText({ type: "welcome", vars: { points: "20" } }, "en", s.wording).body, "20 points for you.");
  assert.throws(() => c.saveWording(s, "welcome", { ...words, en: { title: "Hi", body: "{amount}" } }), /can't fill in/);
  assert.throws(() => c.saveWording(s, "code", { en: { title: "a", body: "b" }, fil: { title: "a", body: "b" } }), /Keep \{code\}/);
  c.saveWording(s, "welcome", null);
  assert.deepEqual(s.wording, {});
});

test("reception can change, add and remove a visit's services", () => {
  const s = fresh();
  const id = book(s, [{ serviceId: "mija-gel", staffId: "carla" }], 840);
  const b = r.getBooking(s, id);
  const fee = b.fee;
  b.status = "confirmed";
  const before = structuredClone(s);
  r.setVisitService(s, now, id, b.lines[0].id, "mija-pedi", "carla");
  assert.deepEqual([b.lines[0].serviceId, b.lines[0].start, b.lines[0].price], ["mija-pedi", 840, 550]);
  r.setVisitService(s, now, id, "", "mija-gel", "carla");
  assert.equal(b.lines[1].start, 840 + 60 + 5);
  assert.equal(b.fee, fee);
  assert.deepEqual(logged(before, s), ["Changed Bea Santos's Gel manicure to Classic pedicure", "Added Gel manicure to Bea Santos's visit"]);
  // Longer than the gap before the next service, with the same person
  assert.throws(() => r.setVisitService(s, now, id, b.lines[0].id, "mija-art", "carla"), /runs into/);
  assert.throws(() => r.setVisitService(s, now, id, "", "nest-vitamin", "ana"), /own booking/);
  assert.throws(() => r.setVisitService(s, now, id, "", "mija-gel", "carla"), /already in/);
  r.removeVisitService(s, now, id, b.lines[1].id);
  assert.throws(() => r.removeVisitService(s, now, id, b.lines[0].id), /at least one/);
});

test("a POS discount typed in wrong can be removed, and a resolved mismatch reopened", () => {
  const s = fresh();
  const line = { loungeId: "mija", receipt: " ab12 ", value: 150, day: s.day };
  r.addPosDiscount(s, line);
  assert.throws(() => r.addPosDiscount(s, line), r.RuleError);
  const row = r.reconcile(s, s.day).find((x) => x.receipt === "AB12")!;
  r.resolveMismatch(s, row.key, "Walk-in promo");
  assert.equal(r.reconcile(s, s.day).find((x) => x.key === row.key)!.resolved, "Walk-in promo");
  r.resolveMismatch(s, row.key, "");
  assert.equal(r.reconcile(s, s.day).find((x) => x.key === row.key)!.resolved, "");
  r.removePosDiscount(s, row.key);
  assert.ok(!r.reconcile(s, s.day).some((x) => x.key === row.key));
});

test("services and types can be put in order, and it is logged", () => {
  const s = fresh();
  const before = structuredClone(s);
  const ids = c.menuOf(s, "mija").map((x) => x.id);
  c.saveServiceOrder(s, "mija", [...ids].reverse());
  // Types keep their own order. Inside a type, the lounge's order counts.
  const nails = (state: S) => c.menuOf(state, "mija").filter((x) => x.kind === "nails").map((x) => x.id);
  assert.deepEqual(nails(s), nails(before).reverse());
  assert.equal(c.menuOf(s, "mija")[0].kind, s.kinds[0].id);
  assert.deepEqual(c.menuOf(s, "asia"), c.menuOf(before, "asia"));
  assert.deepEqual(logged(before, s), ["Changed the order of services at Mija Studio"]);
  assert.throws(() => c.saveServiceOrder(s, "mija", ids.slice(1)), /list has changed/);
  assert.throws(() => c.saveServiceOrder(s, "mija", [ids[1], ...ids.slice(1)]), /list has changed/);

  c.saveKindOrder(s, s.kinds.map((k) => k.id).reverse());
  assert.equal(c.menuOf(s, "mija")[0].kind, "brows");
  assert.equal(logged(before, s).at(-1), "Changed the order of service types");
});

test("a description needs both languages, stays short, and can be cleared", () => {
  const s = fresh();
  assert.throws(() => c.saveService(s, "mija-gel", { ...service(s, "mija-gel"), about: "Lasts two weeks" }), /English and Filipino/);
  assert.throws(() => c.saveService(s, "mija-gel", { ...service(s, "mija-gel"), about: "a".repeat(91), aboutFil: "b" }), /90 characters/);
  c.saveService(s, "mija-gel", { ...service(s, "mija-gel"), about: " Lasts two weeks ", aboutFil: "Tumatagal nang dalawang linggo" });
  assert.equal(r.getService(s, "mija-gel").about, "Lasts two weeks");
  c.saveService(s, "mija-gel", { ...service(s, "mija-gel"), about: "", aboutFil: "" });
  assert.ok(!("about" in r.getService(s, "mija-gel")));
});

test("moving someone to another lounge flags their visits and takes their access along", () => {
  const s = fresh();
  s.bookings = [];
  const id = book(s);
  r.getBooking(s, id).status = "confirmed";
  assert.equal(r.needsMoving(s, now).length, 0);
  const before = structuredClone(s);
  const carla = r.getStaff(s, "carla");
  r.saveStaff(s, { ...carla, loungeId: "nest" });
  assert.deepEqual(r.needsMoving(s, now).map((b) => b.id), [id]);
  assert.ok(!r.staffFor(s, "mija-gel").some((x) => x.id === "carla") && r.staffFor(s, "nest-gel").some((x) => x.id === "carla"));
  assert.deepEqual(s.accounts.find((a) => a.staffId === "carla")!.loungeIds, ["nest"]);
  assert.ok(logged(before, s).includes("Moved Carla Diaz from Mija Studio to Lovely Nest"));

  r.saveStaff(s, carla);
  assert.equal(r.needsMoving(s, now).length, 0);
  r.getBooking(s, id).status = "checked_in";
  assert.throws(() => r.saveStaff(s, { ...carla, loungeId: "nest" }), /with a customer/);
});

test("each lounge has one service on its banner, and only while it can be booked", () => {
  const s = fresh();
  const mija = r.getLounge(s, "mija");
  assert.equal(c.bannerOf(s, mija)!.id, "mija-extensions");
  const before = structuredClone(s);
  c.featureService(s, "mija-gel", true);
  c.featureService(s, "mija-extensions", false); // Not the one showing, so nothing changes
  assert.equal(c.bannerOf(s, mija)!.id, "mija-gel");
  assert.deepEqual(logged(before, s), ["Put Gel manicure on the banner at Mija Studio"]);
  c.removeService(s, now, "mija-gel");
  assert.equal(c.bannerOf(s, mija), undefined);
  c.featureService(s, "mija-gel", false);
  assert.equal(mija.featured, "");
});
