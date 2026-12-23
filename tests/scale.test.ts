import assert from "node:assert/strict";
import { test } from "node:test";
import * as r from "../src/lib/demo/rules.ts";
import { seed } from "../src/lib/demo/seed.ts";
import { addDays, toMs } from "../src/lib/demo/time.ts";
import { matches } from "../src/lib/search.ts";

const now = toMs("2026-12-22", 720);
const later = addDays("2026-12-22", 8);

/** The sample lounges with `extra` more people like each of today's staff. */
function team(extra: number) {
  const s = seed(now);
  for (const x of [...s.staff]) for (let i = 0; i < extra; i++) s.staff.push({ ...structuredClone(x), id: `${x.id}${i}`, name: `${x.name} ${i}` });
  return s;
}
const wants = (s: ReturnType<typeof seed>, ids: string[]) => ids.map((serviceId) => ({ serviceId, staffIds: r.staffFor(s, serviceId).map((x) => x.id) }));

test("anyone's times are every combination's times put together", () => {
  const s = team(1);
  const [a, b] = wants(s, ["mija-classic", "mija-gel"]);
  for (const together of [true, false]) {
    const every = new Set<number>();
    for (const x of a.staffIds) for (const y of b.staffIds) {
      if (together && x === y) continue;
      for (const t of r.openSlots(s, now, later, [{ serviceId: a.serviceId, staffId: x }, { serviceId: b.serviceId, staffId: y }], together)) every.add(t);
    }
    const times = r.openTimes(s, now, later, [a, b], together);
    assert.ok(every.size > 0);
    assert.deepEqual([...times.keys()], [...every].sort((m, n) => m - n));
    // Whoever it suggests really is free then
    for (const [start, picks] of times) assert.ok(r.openSlots(s, now, later, picks, together).includes(start));
  }
});

test("side by side needs a different person for each service", () => {
  const s = seed(now);
  const one = [{ serviceId: "mija-classic", staffIds: ["joy"] }, { serviceId: "mija-gel", staffIds: ["joy"] }];
  assert.equal(r.enoughPeople(one), false);
  assert.equal(r.openTimes(s, now, later, one, true).size, 0);
  // The first service gives way when the second has nobody else
  assert.ok(r.enoughPeople([{ serviceId: "mija-classic", staffIds: ["joy", "carla"] }, one[1]]));
});

test("a booking for anyone works with a team of 40", () => {
  const s = team(4);
  assert.equal(s.staff.length, 40);
  const first = r.earliestTime(s, now, wants(s, ["mija-classic", "mija-gel"]), true)!;
  const id = r.createBooking(s, now, { customerId: "bea", ...first, together: true, source: "receptionist", via: "phone" });
  assert.equal(new Set(r.getBooking(s, id).lines.map((l) => l.staffId)).size, 2);
});

test("a search matches words in any order", () => {
  assert.ok(matches("Ana Flores, Lovely Nest", "nest ana"));
  assert.ok(matches("Ana Flores", " "));
  assert.ok(!matches("Ana Flores", "ana cruz"));
});

test("visit milestones name the visit that reached them", () => {
  const s = seed(now);
  const like = s.bookings.find((b) => b.status === "completed")!;
  s.bookings = Array.from({ length: 6 }, (_, i) => ({ ...structuredClone(like), id: `V${i}`, customerId: "bea", day: addDays("2026-01-10", -i) }));
  s.bookings.push({ ...structuredClone(like), id: "missed", customerId: "bea", day: "2025-01-01", status: "no_show" });
  const { count, reached, next } = r.milestones(s, "bea");
  assert.equal(count, 6);
  // V5 is the oldest finished visit, V1 the fifth
  assert.deepEqual(reached.map((m) => [m.visits, m.booking.id]), [[1, "V5"], [5, "V1"]]);
  assert.equal(next, 10);
  assert.deepEqual(r.milestones(s, "nobody"), { count: 0, reached: [], next: 1 });
});
