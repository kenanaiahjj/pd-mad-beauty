import assert from "node:assert/strict";
import { test } from "node:test";
import { resendInvite, saveAccount, setAccess } from "../src/lib/demo/accounts.ts";
import { changes, record } from "../src/lib/demo/log.ts";
import * as r from "../src/lib/demo/rules.ts";
import { seed } from "../src/lib/demo/seed.ts";
import { toMs } from "../src/lib/demo/time.ts";

const now = toMs("2026-12-22", 720);
const input = { name: "Lia Gomez", email: "lia@example.com", role: "staff" as const, loungeIds: [], staffId: "lia" };

test("an invite takes its lounge from the schedule and refuses bad details", () => {
  const s = seed(now);
  saveAccount(s, now, "", input);
  const lia = s.accounts.at(-1)!;
  assert.deepEqual([lia.status, lia.loungeIds], ["invited", ["nest"]]);
  assert.throws(() => saveAccount(s, now, "", { ...input, email: "other@example.com" }), /already has an account/);
  assert.throws(() => saveAccount(s, now, "", { ...input, email: "LIA@example.com ", role: "manager", loungeIds: ["nest"] }), /already uses/);
  assert.throws(() => saveAccount(s, now, lia.id, { ...input, role: "clinical" }), /nurse or doctor/);
  assert.throws(() => saveAccount(s, now, "", { name: "New", email: "new@example.com", role: "reception", loungeIds: [], staffId: "" }), /at least one lounge/);
});

test("the last group admin keeps access, and nobody can turn off their own", () => {
  const s = seed(now);
  assert.throws(() => setAccess(s, now, "A-sam", false, "A-sam"), /your own/);
  assert.throws(() => setAccess(s, now, "A-sam", false, "A-marco"), /at least one/);
  assert.throws(() => saveAccount(s, now, "A-sam", { name: "Sam", email: "sam@example.com", role: "manager", loungeIds: ["mija"], staffId: "" }), /at least one/);
  setAccess(s, now, "A-rose", true, "A-sam");
  assert.equal(s.accounts.find((a) => a.id === "A-rose")!.status, "active");
  assert.throws(() => resendInvite(s, now, "A-kaye"), /already joined/);
});

test("staff actions are logged with who, where and what, without private notes", () => {
  const s = seed(now);
  const log = (rule: () => unknown, view: "desk" | "admin" | "group" = "desk") => {
    const before = structuredClone(s);
    const from = s.log.length;
    rule();
    record(before, s, now, view);
    return s.log.slice(from);
  };
  const visit = s.bookings.find((b) => b.day === s.day && b.status === "confirmed" && b.lines.length === 1)!;
  const [entry, ...rest] = log(() => r.checkIn(s, now, visit.id));
  assert.equal(rest.length, 0);
  assert.deepEqual([entry.who, entry.area, entry.loungeId], ["Kaye Mendoza", "Bookings", visit.loungeId]);
  assert.match(entry.text, /^Checked in/);
  assert.match(log(() => (s.settings.flatFee = 300), "admin")[0].text, /flat fee \(₱\) from 200 to 300/);
  const [note] = log(() => (r.getCustomer(s, "bea").allergy = "Secret thing"));
  assert.doesNotMatch(note.text, /Secret|Latex/);
  const drip = s.bookings.find((b) => b.status === "pending_review")!;
  assert.doesNotMatch(JSON.stringify(log(() => r.reviewDrip(s, now, drip.id, "ana", "declined", "Takes medicine X"))), /medicine X/);
  assert.equal(log(() => null).length, 0);
  assert.equal(changes(s, structuredClone(s)).length, 0);
});
