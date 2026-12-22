// The figures in the brief's admin reports and success metrics.
import { isUpcoming, paidLeft, reconcile, startOf, toDeduct } from "./rules.ts";
import { addDays, DAY, dayOf, toMs } from "./time.ts";
import type { Booking, State, Voucher } from "./types.ts";

export const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 1000) / 10}%` : "No data yet");
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
function median(list: number[]) {
  if (!list.length) return null;
  const sorted = [...list].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const confirmed = (b: Booking) => b.confirmedAt != null || ["confirmed", "checked_in", "completed", "no_show"].includes(b.status);
const missed = (list: Booking[], until = Infinity) => percent(list.filter((b) => b.status === "no_show" && (b.missedAt ?? 0) <= until).length, list.length);
const useDate = (v: Voucher) => v.usedAt ?? (v.status === "used" ? v.validated : undefined);

export function weekly(s: State) {
  const from = addDays(s.day, -6);
  const visits = s.bookings.filter((b) => b.day >= from && b.day <= s.day);
  const created = s.bookings.filter((b) => dayOf(b.created) >= from && dayOf(b.created) <= s.day);
  const rate = (list: Booking[]) => {
    const eligible = list.filter(confirmed);
    return {
      bookings: eligible.length,
      released: list.filter((b) => b.reason === "Fee not paid in time").length,
      noShow: missed(eligible),
      late: percent(eligible.filter((b) => b.late).length, eligible.length),
    };
  };
  const joined = s.customers.filter((c) => dayOf(c.joined) >= from && dayOf(c.joined) <= s.day);
  return {
    from,
    lounges: s.lounges.map((l) => ({ name: l.name, ...rate(visits.filter((b) => b.loungeId === l.id)) })),
    services: s.services
      .map((x) => ({ name: x.name, lounge: s.lounges.find((l) => l.id === x.loungeId)!.short, ...rate(visits.filter((b) => b.lines.some((l) => l.serviceId === x.id))) }))
      .filter((x) => x.bookings),
    online: created.filter((b) => b.source === "pwa").length,
    counter: created.filter((b) => b.source === "receptionist").length,
    staff: created.filter((b) => b.source === "staff").length,
    joined: joined.length,
    verified: percent(joined.filter((c) => c.verified).length, joined.length),
  };
}

/** Fees kept, less any part refunded later. Each side counts on its own date, so a closed month stays the same. */
function forfeited(s: State, b: Booking, include: (at?: number) => boolean) {
  if (b.forfeitedAt == null) return 0;
  const returned = s.payments.filter((p) => p.bookingId === b.id).flatMap((p) => p.refunds).filter((r) => r.at > b.forfeitedAt! && include(r.at));
  return (include(b.forfeitedAt) ? b.forfeitedAmount ?? b.fee : 0) - sum(returned.map((r) => r.amount));
}

export function monthly(s: State, month: string) {
  const inMonth = (ms?: number) => ms != null && dayOf(ms).startsWith(month);
  const byClose = (ms?: number) => ms != null && dayOf(ms).slice(0, 7) <= month;
  const ledger = s.ledger.filter((e) => inMonth(e.at));
  const vouchers = s.vouchers.filter((v) => v.scenario === "b");
  const used = s.vouchers.filter((v) => inMonth(useDate(v)));
  // Older saved demos recorded returns only in the ledger.
  const returns = new Map(s.ledger.filter((e) => e.kind === "returned").map((e) => [e.voucherCode, e]));
  const endedAt = (v: Voucher) => v.endedAt ?? returns.get(v.code)?.at;
  const ended = (reason: string) => vouchers.filter((v) => inMonth(endedAt(v)) && (v.endReason ?? returns.get(v.code)?.note) === reason).length;
  const provider = s.payments.filter((p) => p.status === "paid" && p.method !== "Store credit");
  const transactions = (paid: State["payments"]) => ({
    collected: sum(paid.filter((p) => inMonth(p.at)).map((p) => p.amount)),
    refunded: sum(paid.flatMap((p) => p.refunds).filter((r) => inMonth(r.at)).map((r) => r.amount)),
  });
  return {
    provider: transactions(provider),
    fees: s.lounges.map((l) => ({
      name: l.name,
      ...transactions(provider.filter((p) => p.loungeId === l.id)),
      forfeited: sum(s.bookings.filter((b) => b.loungeId === l.id).map((b) => forfeited(s, b, inMonth))),
    })),
    issued: sum(ledger.filter((e) => ["welcome", "earn", "correction"].includes(e.kind)).map((e) => e.points)),
    redeemed: sum(used.map((v) => v.points)),
    expired: sum(ledger.filter((e) => e.kind === "expired").map((e) => -e.points)),
    outstanding: sum(s.ledger.filter((e) => byClose(e.at)).map((e) => e.points)),
    vouchers: {
      generated: vouchers.filter((v) => inMonth(v.created)).length,
      validated: vouchers.filter((v) => v.validated && inMonth(v.validated)).length,
      used: used.filter((v) => v.scenario === "b").length,
      expired: ended("Voucher expired"),
      reissued: ended("Reissued"),
      open: sum(vouchers.filter((v) => byClose(v.created) && !byClose(useDate(v)) && !byClose(endedAt(v))).map((v) => v.value)),
    },
    manual: used.filter((v) => v.scenario === "a").length,
    redemptions: s.lounges.map((l) => ({ name: l.name, count: used.filter((v) => v.loungeId === l.id).length, value: sum(used.filter((v) => v.loungeId === l.id).map((v) => v.value)) })),
    channels: channels(s, (at) => inMonth(at)),
  };
}

function channels(s: State, include: (at: number) => boolean, until = Infinity) {
  return (["Email", "Push", "Messenger", "SMS"] as const).map((channel) => {
    const sent = s.messages.filter((m) => !m.inboxOnly && m.channel === channel && include(m.at));
    const delivered = sent.filter((m) => ["delivered", "opened"].includes(m.status) && (m.deliveredAt ?? m.at) <= until);
    const opens = (list: typeof sent) => percent(list.filter((m) => m.status === "opened" && (m.openedAt ?? m.at) <= until).length, list.length);
    return {
      channel, sent: sent.length,
      segments: channel === "SMS" && sent.every((m) => m.segments != null) ? sum(sent.map((m) => m.segments ?? 0)) : null,
      delivered: percent(delivered.length, sent.length),
      bounced: percent(sent.filter((m) => m.status === "bounced" && (m.failedAt ?? m.at) <= until).length, sent.length),
      opened: opens(delivered),
      reminders: opens(delivered.filter((m) => m.type === "reminder")),
      cost: sent.some((m) => m.cost == null) ? null : sum(sent.map((m) => m.cost ?? 0)),
    };
  });
}

export function period(s: State, now: number) {
  const start = toMs(s.settings.launchDay, 0);
  const end = Math.min(now, start + 90 * DAY - 1);
  return { start, end, includes: (ms?: number) => ms != null && ms >= start && ms <= end };
}

export function metrics(s: State, now: number) {
  const { includes, end } = period(s, now);
  const created = s.bookings.filter((b) => includes(b.created));
  const visits = s.bookings.filter((b) => includes(toMs(b.day, startOf(b))));
  const eligible = visits.filter((b) => confirmed(b) && (b.confirmedAt ?? b.created) <= end);
  const members = s.customers.filter((c) => includes(c.joined));
  const share = (test: (id: string) => boolean) => percent(members.filter((c) => test(c.id)).length, members.length);
  const completed = (id: string) => eligible.filter((b) => b.customerId === id && b.status === "completed" && (b.completedAt ?? 0) <= end);
  const seconds = (event: string, key: string, filter: (p: State["events"][number]["props"]) => boolean) => {
    const values = s.events.filter((e) => e.name === event && includes(e.at) && filter(e.props)).map((e) => e.props[key]);
    const value = median(values.filter((n): n is number => typeof n === "number" && n >= 0));
    return value === null ? "No data yet" : `${Math.round(value * 1000) / 1000} s`;
  };
  const fees = s.bookings.filter((b) => b.fee > 0 && includes(b.promptedAt));
  const covered = fees.filter((b) => {
    const payments = s.payments.filter((p) => p.bookingId === b.id && p.status === "paid" && p.at <= end);
    return sum(payments.map((p) => p.amount)) >= b.fee;
  });
  const walkIns = visits.filter((b) => b.via === "walk_in");
  const used = s.vouchers.filter((v) => includes(useDate(v)));
  const days = new Set(used.map((v) => dayOf(useDate(v)!)));
  const unmatched = [...days].flatMap((day) => reconcile(s, day)).filter((r) => r.problem && used.some((v) => v.code === r.code));
  const delivery = channels(s, includes, end);
  const baseline = s.settings.baselinePercent;
  return [
    ["Online booking share", percent(created.filter((b) => b.source === "pwa").length, created.length), "30%"],
    ["No-show rate", missed(eligible, end), "Below 5%"],
    ["Before fees · baseline", baseline >= 0 ? `${baseline}%` : "Set in Rules", "Reference"],
    ["After launch · with fee", missed(eligible.filter((b) => b.fee > 0), end), baseline >= 0 ? `At most ${baseline / 2}%` : "Half baseline"],
    ["After launch · no fee", missed(eligible.filter((b) => !b.fee), end), "Comparison"],
    ["Walk-ins who registered that day", percent(walkIns.filter((b) => members.some((c) => c.id === b.customerId && dayOf(c.joined) === b.day)).length, walkIns.length), "70%"],
    ["Registered members", String(members.length), "600"],
    ["Emails verified within 7 days", percent(members.filter((c) => c.verified && (c.verifiedAt ?? c.joined) <= Math.min(end, c.joined + 7 * DAY)).length, members.length), "90%"],
    ["Registration time", seconds("Registration Completed", "seconds_total", (p) => p.email_verified === true), "Under 30 s"],
    ["Email code delivery time", seconds("Message Delivered", "seconds_to_deliver", (p) => p.message_type === "code" && p.channel === "email"), "Under 20 s"],
    ["Members with a mobile number", percent(members.filter((c) => c.mobile).length, members.length), "Tracked only"],
    ["Repeat visits in 90 days", share((id) => completed(id).length >= 2), "50%"],
    ["Members who redeemed points", share((id) => used.some((v) => v.customerId === id)), "25%"],
    ["Unmatched redemptions", String(unmatched.length), "0"],
    ["Members who visit 2 or more lounges", share((id) => new Set(completed(id).map((b) => b.loungeId)).size >= 2), "15%"],
    ["Receptionist booking time", seconds("Booking Created", "seconds_to_book", (p) => p.source === "receptionist"), "Under 60 s"],
    ["Fees paid when asked", percent(covered.length, fees.length), "80%"],
    ...delivery.map((c) => [`${c.channel} delivered`, c.delivered, "95%"]),
    ["Email bounces", delivery[0].bounced, "Below 2%"],
    ...delivery.filter((c) => c.channel !== "SMS").map((c) => [`${c.channel} reminders opened`, c.reminders, c.channel === "Email" ? "40%" : "60%"]),
    ["Members with push on", percent(members.filter((c) => c.push).length, members.length), "40%"],
  ] as [string, string, string][];
}

export function daily(s: State, day: string) {
  const list = s.bookings.filter((b) => b.day === day && b.status !== "cancelled");
  const row = (name: string, group: string, mine: Booking[], billed = mine) => ({
    name,
    group,
    bookings: mine.length,
    checkedIn: mine.filter((b) => b.status === "checked_in" || b.status === "completed").length,
    pending: mine.filter((b) => b.status === "pending_fee").length,
    review: mine.filter((b) => b.status === "pending_review").length,
    gross: sum(billed.flatMap((b) => s.payments.filter((p) => p.bookingId === b.id && p.status === "paid").map((p) => p.amount))),
    fees: sum(billed.map((b) => paidLeft(s, b.id))),
    toDeduct: sum(billed.filter(isUpcoming).map((b) => toDeduct(s, b))),
  });
  return {
    lounges: s.lounges.map((l) => row(l.name, "", list.filter((b) => b.loungeId === l.id))),
    staff: s.staff.map((x) => row(x.name, s.lounges.find((l) => l.id === x.loungeId)!.name, list.filter((b) => b.lines.some((l) => l.staffId === x.id)), list.filter((b) => b.lines[0]?.staffId === x.id))),
  };
}

export function daySummary(s: State, day: string, lounge: string) {
  const here = (r: { loungeId: string }) => !lounge || r.loungeId === lounge;
  const onDay = (at?: number) => at != null && dayOf(at) === day;
  const all = reconcile(s, day).filter(here).map((r) => {
    const voucher = s.vouchers.find((v) => v.code === r.code);
    const actor = r.validatedBy;
    return {
      ...r,
      actor: actor ?? "",
      validator: actor ? s.accounts.find((a) => a.id === actor)?.name ?? actor : "—",
      points: voucher?.points ?? 0,
      kind: !voucher ? "POS only" : voucher.status !== "used" ? "Pending" : voucher.scenario === "a" ? "Manual" : "Voucher",
    };
  });
  const app = all.filter((r) => r.kind === "Manual" || r.kind === "Voucher");
  const summarize = (name: string, list: typeof all) => ({
    name, count: list.length, value: sum(list.map((r) => r.value)), points: sum(list.map((r) => r.points)),
  });
  const groups = [
    summarize("App redemptions", app),
    summarize("Matched to POS", app.filter((r) => !r.problem)),
    summarize("Needs review", app.filter((r) => r.problem && !r.resolved)),
    summarize("Resolved exceptions", app.filter((r) => r.problem && r.resolved)),
    summarize("Pending", all.filter((r) => r.kind === "Pending")),
    summarize("POS only", all.filter((r) => r.kind === "POS only")),
  ];
  const actors = [...new Set(app.map((r) => r.actor))].map((actor) => {
    const list = app.filter((r) => r.actor === actor);
    return { actor, ...summarize(actor ? list[0].validator : "Unrecorded", list) };
  });
  const earned = s.ledger.filter((e) => here(e) && onDay(e.at) && e.kind === "earn");
  const corrected = s.ledger.filter((e) => here(e) && onDay(e.at) && e.kind === "correction");
  const payments = s.payments.filter((p) => here(p) && p.status === "paid" && p.method !== "Store credit");
  const collected = payments.filter((p) => onDay(p.at));
  const refunds = payments.flatMap((p) => p.refunds).filter((r) => onDay(r.at));
  const deducted = s.bookings.filter((b) => here(b) && onDay(b.deductedAt) && (b.deductedAmount ?? 0) > 0);
  const kept = s.bookings.filter(here).map((b) => forfeited(s, b, onDay)).filter((value) => value !== 0);
  const fees = [
    { name: "Collected", count: new Set(collected.map((p) => p.bookingId)).size, value: sum(collected.map((p) => p.amount)) },
    { name: "Deducted at POS", count: deducted.length, value: sum(deducted.map((b) => b.deductedAmount ?? 0)) },
    { name: "Forfeited", count: kept.length, value: sum(kept) },
    { name: "Refunded", count: refunds.length, value: sum(refunds.map((r) => r.amount)) },
  ];
  return { all, groups, actors, fees, credited: sum([...earned, ...corrected].map((e) => e.points)), visits: earned.length };
}
