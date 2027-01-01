// Sample people, prices and visits. Everything here is made up.
import { balance, pairKey } from "./rules.ts";
import { addDays, DAY, dayOf, HOUR, toMs, weekday } from "./time.ts";
import type { Account, Booking, HealthQuestion, LogEntry, Customer, Kind, Service, ServiceKind, Staff, State, ProductImageName } from "./types.ts";

export const seedKinds = (): ServiceKind[] => [
  { id: "lashes", name: "Lashes", fil: "Pilikmata", tip: "Come with clean lashes and no mascara.", tipFil: "Dumating nang malinis ang pilikmata at walang mascara." },
  { id: "nails", name: "Nails", fil: "Kuko", tip: "Bring a photo of a nail design you love.", tipFil: "Magdala ng larawan ng nail design na gusto mo." },
  { id: "brows", name: "Brows", fil: "Kilay", tip: "Skip brow makeup that day.", tipFil: "Huwag munang maglagay ng makeup sa kilay." },
  { id: "drip", name: "Drips", fil: "Drip", tip: "", tipFil: "" },
];
/** Lounges customers can combine in one visit. Also used for sample data saved before this existed. */
export const seedLoungePairs = (): State["loungePairs"] => ({ [pairKey("mija", "asia")]: true });
const KINDS: Kind[] = seedKinds().map((k) => k.id);

/** Our draft wording. No doctor has approved it, so the app shows it as a draft. */
const QUESTIONS: HealthQuestion[] = [
  { id: "pregnant", en: "Are you pregnant or breastfeeding?", fil: "Buntis ka ba o nagpapasuso?" },
  { id: "heart", en: "Do you have a heart condition?", fil: "May sakit ka ba sa puso?" },
  { id: "kidney", en: "Do you have a kidney condition?", fil: "May sakit ka ba sa bato?" },
  { id: "blood", en: "Do you have high blood pressure or diabetes?", fil: "May high blood o diabetes ka ba?" },
  { id: "allergy", en: "Have you had an allergic reaction to a medicine or vitamin?", fil: "Nagka-allergy ka na ba sa gamot o bitamina?" },
];
const HEALTHY = Object.fromEntries(QUESTIONS.map((q) => [q.id, false]));

export function policyDefaults(today: string) {
  return {
    earlyOutcome: "credit", lateOutcome: "forfeit", noShowOutcome: "forfeit", waiveWalkIn: true,
    pointsBasis: "net", launchDay: addDays(today, -75), baselinePercent: -1, asbirPercent: -1,
    settlementDays: -1, welcomeSponsor: "mija", settlementRate: 0.5,
  } as const;
}

/** Each lounge starts with one service on its banner. Also used for sample data saved before banners existed. */
const FEATURED: Record<string, [id: string, about: string, aboutFil: string]> = {
  mija: ["mija-extensions", "Added length, shaped the way you like it.", "Mas mahabang kuko, sa hugis na gusto mo."],
  asia: ["asia-wispy", "Light and feathery, with a few longer lashes.", "Magaan at malambot, may ilang mas mahabang pilik."],
  nest: ["nest-gel", "One colour or two, and dry before you leave.", "Isa o dalawang kulay, tuyo na bago ka umalis."],
};
export function addBanners(s: State) {
  for (const l of s.lounges) {
    if (l.featured !== undefined || !FEATURED[l.id]) continue;
    const [id, about, aboutFil] = FEATURED[l.id];
    const service = s.services.find((x) => x.id === id);
    if (!service) continue;
    l.featured = id;
    if (!service.about) Object.assign(service, { about, aboutFil });
  }
  return s;
}

export function seed(now: number): State {
  const today = dayOf(now);
  const service = (id: string, name: string, kind: Kind, minutes: number, price: number, image?: ProductImageName): Service => ({
    id, loungeId: id.split("-")[0], name, kind, minutes, price, buffer: minutes > 60 ? 10 : 5, feeRule: "auto", active: true, image,
  });
  const staff = (id: string, loungeId: string, name: string, role: Staff["role"], kinds: Kind[], breakStarts: number, off: number): Staff => ({
    id, loungeId, name, role, kinds, starts: 600, ends: 1140, breakStarts, breakEnds: breakStarts + 60, daysOff: [weekday(addDays(today, off))], datesOff: [], otherShifts: {},
  });
  // Placeholders until MAD Beauty sends the real details.
  const place = (n: number) => ({ address: `Sample address ${n}, Metro Manila`, phone: `0917 555 020${n}`, opens: 600, closes: 1140, closedDays: [], otherHours: {}, closures: [] });
  let members = 0;
  // Most joined just after the sample launch, so the Targets report has something to count.
  const customer = (id: string, name: string, extra: Partial<Customer> = {}): Customer => ({
    id, member: ++members, name, email: `${name.toLowerCase().replace(/\W+/g, ".")}@example.com`, verified: true, mobile: "", birthday: "", notes: "", allergy: "",
    marketing: false, messenger: false, push: true, language: "en", credit: 0, joined: now - (62 + members) * DAY, ...extra,
  });

  const s: State = {
    day: today,
    seededOn: today,
    nextId: 1000,
    customerId: "bea",
    staffId: "joy",
    lounges: [
      { id: "mija", name: "Mija Studio", short: "Mija", color: "#c9386f", logo: "", mark: "mija", image: "polish", ...place(1) },
      { id: "asia", name: "Asia's Lashes", short: "Asia's", color: "#7a4fa3", logo: "", mark: "asia", image: "lashes", ...place(2) },
      { id: "nest", name: "Lovely Nest", short: "Nest", color: "#2f7d6b", logo: "", mark: "nest", image: "vial", ...place(3) },
    ],
    kinds: seedKinds(),
    wording: {},
    services: [
      service("mija-classic", "Classic lash set", "lashes", 90, 1200),
      service("mija-hybrid", "Hybrid lash set", "lashes", 105, 1500, "wispy"),
      service("mija-lift", "Lash lift and tint", "lashes", 60, 950, "wand"),
      service("mija-gel", "Gel manicure", "nails", 60, 650),
      service("mija-extensions", "Soft gel extensions", "nails", 90, 1300, "tips"),
      service("mija-art", "Nail art set", "nails", 90, 1100, "trio"),
      service("mija-pedi", "Classic pedicure", "nails", 60, 550, "pedi"),
      service("mija-brow", "Brow shaping", "brows", 30, 400),
      service("mija-tint", "Brow tint", "brows", 30, 450, "pot"),
      service("asia-classic", "Classic lash set", "lashes", 90, 1200),
      service("asia-wispy", "Wispy lash set", "lashes", 105, 1600, "wispy"),
      service("asia-volume", "Volume lash set", "lashes", 120, 1800),
      service("asia-refill", "Lash refill", "lashes", 60, 700, "tweezers"),
      service("asia-lift", "Lash lift and tint", "lashes", 60, 900, "wand"),
      service("asia-removal", "Lash removal", "lashes", 30, 300, "dropper"),
      service("asia-brow", "Brow lamination", "brows", 60, 900),
      service("asia-tint", "Brow tint", "brows", 30, 450, "pot"),
      service("nest-hydration", "Hydration drip", "drip", 60, 1800),
      service("nest-vitamin", "Vitamin C drip", "drip", 60, 2200, "citrus"),
      service("nest-bcomplex", "B-complex drip", "drip", 60, 2000, "ampoules"),
      service("nest-gel", "Gel manicure", "nails", 60, 650),
      service("nest-pedi", "Gel pedicure", "nails", 60, 750, "pedi"),
      service("nest-repair", "Nail repair treatment", "nails", 45, 500, "dropper"),
    ],
    staff: [
      staff("joy", "mija", "Joy Ramos", "Stylist", ["lashes", "brows"], 780, 3),
      staff("carla", "mija", "Carla Diaz", "Technician", ["nails"], 780, 4),
      staff("ella", "mija", "Ella Cruz", "Technician", ["nails", "brows"], 780, 5),
      staff("rina", "asia", "Rina Lim", "Stylist", ["lashes"], 720, 3),
      staff("mika", "asia", "Mika Tan", "Stylist", ["lashes", "brows"], 780, 4),
      staff("ana", "nest", "Ana Flores", "Nurse", ["drip"], 720, 5),
      staff("reyes", "nest", "Dr. Paolo Reyes", "Doctor", ["drip"], 780, 2),
      staff("lia", "nest", "Lia Gomez", "Technician", ["nails"], 780, 3),
    ],
    pairs: Object.fromEntries(KINDS.flatMap((a, i) => KINDS.slice(i + 1).map((b) => [pairKey(a, b), b === "nails" || a === "nails"]))),
    loungePairs: seedLoungePairs(),
    customers: [
      customer("bea", "Bea Santos", { joined: now - 300 * DAY, mobile: "0917 555 0101", messenger: true, notes: "Likes a quiet room.", allergy: "Latex" }),
      customer("ana-c", "Ana Cruz"),
      customer("liza", "Liza Ramos", { messenger: true }),
      customer("mia", "Mia Tan", { push: false, mobile: "0917 555 0102" }),
      customer("grace", "Grace Lopez", { allergy: "Lash glue" }),
      customer("nina", "Nina Garcia", { joined: now - 6 * DAY }),
      customer("tess", "Tess Mendoza"),
      customer("kim", "Kim Bautista", { verified: false, joined: now - 1 * DAY }),
      customer("joan", "Joan Villanueva", { notes: "Prefers short nails." }),
      customer("pat", "Pat Aquino"),
    ],
    bookings: [], payments: [], ledger: [], vouchers: [], posDiscounts: [], resolved: {}, messages: [],
    settings: {
      ...policyDefaults(today),
      flatFee: 200, percentFee: 30, longMinutes: 120, highValue: 2000, freeCancelHours: 24, holdMinutes: 10, pesosPerPoint: 20, pointValue: 0.5,
      welcomePoints: 50, voucherStep: 50, voucherHours: 24, approvalAbove: 500, onlineMax: 2, expiryMonths: 12, smsCost: 0.56,
    },
    healthForm: { version: 1, questions: QUESTIONS, approvedBy: "", approvedAt: 0 },
    accounts: [], using: { desk: "A-kaye", admin: "A-marco", group: "A-sam" }, log: [],
    events: [], lang: "en", utm: { source: "", medium: "", campaign: "" }, otp: null,
  };

  for (const c of s.customers) {
    s.ledger.push({ id: `E-w-${c.id}`, customerId: c.id, loungeId: s.settings.welcomeSponsor, points: 50, kind: "welcome", receipt: "", bill: 0, bookingId: "", voucherCode: "", note: "", at: c.joined });
  }

  let receipt = 4000;
  function visit(day: string, customerId: string, lines: [string, string, number][], extra: Partial<Booking> = {}) {
    const id = `B-${s.nextId++}`;
    const services = lines.map(([serviceId]) => s.services.find((x) => x.id === serviceId)!);
    const built = lines.map(([serviceId, staffId, start], i) => ({ id: `${id}-${i + 1}`, serviceId, staffId, start, minutes: services[i].minutes, price: services[i].price, done: false }));
    const begins = toMs(day, Math.min(...built.map((l) => l.start)));
    const ends = toMs(day, Math.max(...built.map((l) => l.start + l.minutes)));
    const drip = services.some((x) => x.kind === "drip");
    const b: Booking = {
      id, customerId, loungeId: services[0].loungeId, day, lines: built, source: "pwa", via: extra.source === "receptionist" ? (s.nextId % 2 ? "walk_in" : "phone") : "app",
      status: ends <= now ? "completed" : begins <= now ? "checked_in" : "confirmed",
      fee: 0, feeStatus: "none", holdUntil: 0, reminded: true, remindedSoon: begins <= now + 2 * HOUR, reason: "", late: false, created: begins - 3 * DAY,
      health: drip ? { answers: HEALTHY, medicines: "", consent: true, asked: QUESTIONS, version: 1 } : null,
      review: drip ? { by: "Ana Flores", outcome: "cleared", note: "", at: begins - 2 * DAY } : null,
      ...extra,
    };
    if (!["pending_review", "pending_fee"].includes(b.status)) b.confirmedAt = b.review?.at ?? b.created;
    if (b.fee) b.promptedAt = b.created;
    if (b.feeStatus === "forfeited") {
      b.forfeitedAt = begins;
      b.forfeitedAmount = b.fee;
    }
    if (b.status === "completed") {
      b.completedAt = ends;
      b.deductedAt = ends;
      b.deductedAmount = b.fee;
      const bill = services.reduce((sum, x) => sum + x.price, 0);
      b.lines.forEach((l) => (l.done = true));
      s.ledger.push({ id: `E-${id}`, customerId, loungeId: b.loungeId, points: Math.floor(bill / 20), rate: 20, kind: "earn", receipt: String(receipt++).padStart(6, "0"), bill, bookingId: id, voucherCode: "", note: "", at: ends });
    }
    if (b.fee && b.feeStatus !== "due") {
      b.paidAt = b.created;
      s.payments.push({ id: `P-${id}`, bookingId: id, loungeId: b.loungeId, customerId, amount: b.fee, method: s.nextId % 2 ? "GCash" : "Maya", status: "paid", at: b.created, refunds: [] });
    }
    s.bookings.push(b);
    return b;
  }

  // Bea's past year
  for (let i = 14; i >= 2; i--) {
    visit(addDays(today, -i * 21), "bea", i % 3 ? [["mija-gel", "carla", 840]] : [["mija-classic", "joy", 840], ["mija-gel", "carla", 840]]);
  }
  visit(addDays(today, -21), "bea", [["asia-classic", "rina", 900]]);

  // The last 30 days
  const menu: [string, string][] = [["mija-gel", "ella"], ["asia-refill", "mika"], ["mija-classic", "joy"], ["nest-gel", "lia"], ["asia-volume", "rina"], ["nest-hydration", "ana"], ["mija-pedi", "carla"], ["asia-brow", "mika"]];
  const people = ["ana-c", "liza", "mia", "grace", "tess", "joan", "pat"];
  for (let i = 1; i <= 44; i++) {
    const [serviceId, staffId] = menu[i % menu.length];
    const item = s.services.find((x) => x.id === serviceId)!;
    const fee = item.kind === "drip" || item.minutes >= 120 ? Math.round(item.price * 0.3) : 0;
    const status = i % 19 === 0 ? "no_show" : i % 13 === 0 ? "cancelled" : "completed";
    visit(addDays(today, -Math.ceil(i * 0.66)), people[i % people.length], [[serviceId, staffId, i % 2 ? 870 : 990]], {
      status, fee, feeStatus: !fee ? "none" : status === "completed" ? "paid" : "forfeited", source: i % 3 ? "receptionist" : "pwa",
      reason: status === "cancelled" ? "Cancelled by customer" : "", late: status === "cancelled",
    });
  }

  // Today. Status follows the clock: done, in the chair, or still to come.
  visit(today, "ana-c", [["mija-gel", "carla", 600]], { source: "receptionist" });
  visit(today, "grace", [["mija-classic", "joy", 630]]);
  visit(today, "joan", [["mija-pedi", "ella", 660], ["mija-gel", "carla", 670]], { source: "receptionist" });
  visit(today, "tess", [["mija-brow", "joy", 855], ["mija-gel", "carla", 855]]);
  visit(today, "pat", [["mija-gel", "ella", 960]]);
  visit(today, "mia", [["mija-classic", "joy", 990]]);
  visit(today, "liza", [["asia-volume", "rina", 600]], { fee: 540, feeStatus: "paid" });
  visit(today, "pat", [["asia-refill", "mika", 660]], { source: "receptionist" });
  visit(today, "ana-c", [["asia-brow", "mika", 900]]);
  visit(today, "grace", [["asia-volume", "rina", 960]], { fee: 540, feeStatus: "paid" });
  visit(today, "joan", [["nest-hydration", "ana", 840], ["nest-gel", "lia", 840]], { fee: 540, feeStatus: "paid" });
  visit(today, "tess", [["nest-gel", "lia", 1020]], { source: "receptionist" });

  // Coming up
  visit(addDays(today, 6), "bea", [["mija-classic", "joy", 840], ["mija-gel", "carla", 840]]);
  const waiting = { status: "pending_review", feeStatus: "paid", review: null } as const;
  visit(addDays(today, 1), "liza", [["nest-hydration", "ana", 900]], { ...waiting, fee: 540, health: { answers: { ...HEALTHY, allergy: true }, medicines: "Cetirizine when needed", consent: true, asked: QUESTIONS, version: 1 } });
  visit(addDays(today, 1), "tess", [["nest-vitamin", "reyes", 960]], { ...waiting, fee: 660, health: { answers: HEALTHY, medicines: "", consent: true, asked: QUESTIONS, version: 1 } });
  visit(addDays(today, 1), "nina", [["asia-classic", "mika", 840]], { status: "pending_fee", fee: 200, feeStatus: "due", holdUntil: now + 10 * 60_000, created: now });

  // Vouchers and the POS side of them
  const voucher = (code: string, customerId: string, value: number, extra: Partial<State["vouchers"][number]>) => {
    const at = now - 2 * HOUR;
    s.vouchers.push({ code, customerId, value, points: value * 2, scenario: "b", confirmCode: "", status: "used", created: at, expires: at + DAY, loungeId: "", receipt: "", approvedBy: "", validated: now, ...extra });
    s.ledger.push({ id: `E-${code}`, customerId, loungeId: "", points: -value * 2, kind: "voucher", receipt: "", bill: 0, bookingId: "", voucherCode: code, note: "", at });
  };
  voucher("MB-6C1WXR", "bea", 100, { status: "active", validated: 0 });
  voucher("MB-9D3FKA", "ana-c", 100, { loungeId: "mija", receipt: "004176" });
  voucher("MB-7K2QTN", "grace", 100, { loungeId: "mija", status: "locked" });
  voucher("MB-4XN8PB", "pat", 50, { loungeId: "asia", receipt: "002231" });
  voucher("MB-2HT6VE", "joan", 50, { loungeId: "nest", receipt: "001093" });
  voucher("MB-8RL5MC", "liza", 600, { loungeId: "asia", status: "awaiting_approval" });
  for (const v of s.vouchers) {
    if (v.validated) v.validatedBy = s.using.desk;
    if (v.status === "used") {
      v.usedAt = v.validated;
      v.settlementRate = s.settings.settlementRate;
    }
  }
  s.posDiscounts = [
    { id: "D-1", loungeId: "mija", receipt: "004176", value: 100, day: today },
    { id: "D-2", loungeId: "nest", receipt: "001093", value: 100, day: today },
    { id: "D-3", loungeId: "asia", receipt: "002240", value: 50, day: today },
  ];

  // Nobody starts with a negative balance.
  for (const c of s.customers) {
    const short = 100 - balance(s, c.id);
    if (short > 0 && c.id !== "kim" && c.id !== "nina") {
      s.ledger.push({ id: `E-t-${c.id}`, customerId: c.id, loungeId: "mija", points: short, kind: "earn", receipt: String(receipt++).padStart(6, "0"), bill: short * 20, bookingId: "", voucherCode: "", note: "", at: now - 60 * DAY });
    }
  }

  const account = (id: string, name: string, role: Account["role"], loungeIds: string[], staffId = "", extra: Partial<Account> = {}): Account => ({
    id: `A-${id}`, name, email: `${name.toLowerCase().replace(/\W+/g, ".")}@example.com`, role, loungeIds, staffId, status: "active", invited: now - 90 * DAY, seen: now - (id.length % 5) * HOUR - 600_000, ...extra,
  });
  s.accounts = [
    account("sam", "Sam Villar", "admin", [], "", { pin: "1357" }),
    account("marco", "Marco Reyes", "manager", ["mija", "asia", "nest"], "", { pin: "2468" }),
    account("tina", "Tina Bautista", "manager", ["nest"], "", { pin: "8642" }),
    account("kaye", "Kaye Mendoza", "reception", ["mija", "asia", "nest"]),
    account("jun", "Jun Perez", "reception", ["asia"], "", { status: "invited", invited: now - 2 * DAY, seen: 0 }),
    account("rose", "Rose Domingo", "reception", ["nest"], "", { status: "off", seen: now - 40 * DAY }),
    // Lia Gomez has no account yet
    ...s.staff.filter((x) => x.id !== "lia").map((x) => account(x.id, x.name, x.role === "Nurse" || x.role === "Doctor" ? "clinical" : "staff", [x.loungeId], x.id)),
  ];
  const past = (hours: number, id: string, area: LogEntry["area"], loungeId: string, text: string) => {
    s.log.push({ id: `G-${s.nextId++}`, at: now - hours * HOUR, accountId: `A-${id}`, who: s.accounts.find((a) => a.id === `A-${id}`)!.name, area, loungeId, text });
  };
  past(75, "sam", "Access", "nest", "Turned off access for Rose Domingo");
  past(51, "marco", "Settings", "asia", "Changed the price of Lash refill from ₱650 to ₱700");
  past(49, "sam", "Access", "asia", "Invited Jun Perez as receptionist");
  past(28, "tina", "Settings", "nest", "Changed the schedule of Ana Flores");
  past(26, "kaye", "Customers", "", "Registered Kim Bautista");
  past(5, "marco", "Settings", "", "Changed the manager approval limit (₱) from 400 to 500");
  past(3, "kaye", "Points", "mija", "Used a ₱100 voucher for Ana Cruz on receipt 004176");
  past(2, "kaye", "Points", "asia", "Checked a ₱600 voucher for Liza Ramos");

  const next = s.bookings.find((b) => b.customerId === "bea" && b.day > today)!;
  const vars = { service: "Classic lash set + Gel manicure", lounge: "Mija Studio", when: "2:00 PM" };
  s.messages = [
    { id: "M-1", customerId: "bea", bookingId: next.id, type: "confirmed", vars, channel: "Push", status: "opened", fallback: false, waiting: false, read: false, at: now - 3 * HOUR },
    { id: "M-2", customerId: "bea", bookingId: next.id, type: "confirmed", vars, channel: "Email", status: "delivered", fallback: false, waiting: false, read: true, at: now - 3 * HOUR },
    { id: "M-3", customerId: "bea", bookingId: "", type: "earned", vars: { points: "60" }, channel: "Push", status: "opened", fallback: false, waiting: false, read: true, at: now - 21 * DAY },
    { id: "M-4", customerId: "mia", bookingId: "", type: "reminder", vars: { ...vars, service: "Classic lash set", when: "4:30 PM" }, channel: "Push", status: "failed", fallback: false, waiting: false, read: true, at: now - 22 * HOUR },
    { id: "M-5", cost: s.settings.smsCost, segments: 1, customerId: "mia", bookingId: "", type: "reminder", vars: { ...vars, service: "Classic lash set", when: "4:30 PM" }, channel: "SMS", status: "delivered", fallback: true, waiting: false, read: true, at: now - 22 * HOUR + 300_000 },
    { id: "M-6", customerId: "kim", bookingId: "", type: "code", vars: {}, channel: "Email", status: "bounced", fallback: false, waiting: false, read: true, at: now - DAY },
  ];
  return addBanners(s);
}
