// The app's data model. The screens run on sample data in this shape until the database exists.

/** A service type's id. The lounges can add their own; "drip" is the one the health check hangs on. */
export type Kind = string;
/** A type of service, in the order customers see them. */
export type ServiceKind = {
  id: Kind;
  name: string;
  fil: string;
  /** What to do before the visit. Empty shows nothing. */
  tip: string;
  tipFil: string;
};
export type ProductImageName =
  | "polish" | "lashes" | "vial" | "brow" | "duo" | "orb"
  | "wispy" | "wand" | "tweezers" | "tips" | "trio" | "pedi" | "dropper" | "pot" | "citrus" | "ampoules";

/** One of our pictures by name, or the address of an uploaded one. */
export type Picture = ProductImageName | `data:${string}` | `https://${string}`;

export type Hours = { opens: number; closes: number };
export type Shift = { starts: number; ends: number; breakStarts: number; breakEnds: number };
/** Days a lounge is shut, first and last day included. Customers see the reason. */
export type Closure = { id: string; from: string; to: string; reason: string };

export type LoungeMarkName = "mija" | "asia" | "nest";

/** One record per lounge: a rename, rebrand or move only changes this. */
export type Lounge = Hours & {
  id: string;
  name: string;
  short: string;
  color: string;
  /** An uploaded logo, or empty to show the mark. */
  logo: string;
  /** Our one-colour version of the lounge's logo, or empty for none. */
  mark: LoungeMarkName | "";
  image: Picture;
  address: string;
  phone: string;
  /** Weekdays always closed, 0 is Sunday. */
  closedDays: number[];
  /** Weekdays with hours that differ from the usual ones. */
  otherHours: Record<number, Hours>;
  closures: Closure[];
  /** The service on this lounge's booking banner, or empty for none. */
  featured?: string;
};

export type Service = {
  id: string;
  loungeId: string;
  name: string;
  kind: Kind;
  minutes: number;
  buffer: number;
  price: number;
  feeRule: "auto" | "always" | "never";
  active: boolean;
  /** Its own picture. Without one, the picture for its kind shows. */
  image?: Picture;
  /** A short line customers read under the name, in both languages or neither. */
  about?: string;
  aboutFil?: string;
  /** When it was taken off the menu for good. Visits that used it keep it. */
  removed?: number;
};

export type Staff = Shift & {
  id: string;
  loungeId: string;
  name: string;
  role: "Stylist" | "Technician" | "Nurse" | "Doctor";
  kinds: Kind[];
  /** Weekdays off, 0 is Sunday. */
  daysOff: number[];
  datesOff: string[];
  /** Weekdays with a shift that differs from the usual one. */
  otherShifts: Record<number, Shift>;
  /** Set when someone is leaving. They can't be booked after this day, and their past visits stay. */
  lastDay?: string;
};

export type Customer = {
  privacy?: { version: string; at: number; source: "pwa" | "receptionist" };
  messengerPages?: Record<string, number>;
  id: string;
  /** Counts up from 1. Shown as MAD-0000-0001. */
  member: number;
  name: string;
  email: string;
  verified: boolean;
  mobile: string;
  birthday: string;
  notes: string;
  allergy: string;
  marketing: boolean;
  messenger: boolean;
  push: boolean;
  language: "en" | "fil";
  /** Store credit in pesos, from early cancellations. */
  credit: number;
  joined: number;
  /** When the email was verified, if that was after joining. */
  verifiedAt?: number;
};

export type BookingStatus =
  | "pending_fee"
  | "pending_review"
  | "confirmed"
  | "checked_in"
  | "completed"
  | "cancelled"
  | "no_show";

/** The price is the one on the day of booking, so changing a service's price never changes a visit. */
export type Line = { id: string; serviceId: string; staffId: string; start: number; minutes: number; price: number; done: boolean };

export type HealthQuestion = { id: string; en: string; fil: string };
/** The questions customers get now. A doctor approves each version. */
export type HealthForm = { version: number; questions: HealthQuestion[]; approvedBy: string; approvedAt: number };
/** Keeps the questions as they were asked, so later edits never change what someone answered. */
export type Health = { answers: Record<string, boolean>; medicines: string; consent: boolean; asked: HealthQuestion[]; version: number };

export type Booking = {
  confirmedAt?: number;
  promptedAt?: number;
  paidAt?: number;
  forfeitedAt?: number;
  forfeitedAmount?: number;
  cancelledAt?: number;
  creditRemaining?: number;
  deductedAt?: number;
  deductedAmount?: number;
  completedAt?: number;
  checkedInAt?: number;
  missedAt?: number;
  id: string;
  customerId: string;
  loungeId: string;
  day: string;
  lines: Line[];
  status: BookingStatus;
  source: "pwa" | "receptionist" | "staff";
  via: "app" | "walk_in" | "phone" | "messenger" | "staff";
  fee: number;
  feeStatus: "none" | "due" | "paid" | "forfeited" | "credited" | "refunded" | "partly_refunded";
  holdUntil: number;
  /** Clinical staff only. */
  health: Health | null;
  review: { by: string; outcome: "cleared" | "declined"; note: string; at: number } | null;
  /** Reminders already sent: 24 hours before, 2 hours before. */
  reminded: boolean;
  remindedSoon: boolean;
  reason: string;
  /** The customer cancelled inside the free-cancel window. */
  late: boolean;
  created: number;
};

export type Method = "GCash" | "Maya" | "QR Ph" | "Store credit";

export type Payment = {
  providerFee?: number;
  settlementDay?: string;
  failureReason?: string;
  /** Store credit only: the cancelled bookings the credit came from. */
  creditFrom?: string[];
  id: string;
  bookingId: string;
  loungeId: string;
  customerId: string;
  amount: number;
  method: Method;
  status: "paid" | "failed";
  at: number;
  refunds: { amount: number; reason: string; to: string; at: number }[];
};

export type LedgerEntry = {
  corrects?: string;
  postedBy?: string;
  basis?: Settings["pointsBasis"];
  /** Taken off in the POS apart from vouchers, in pesos. */
  discount?: number;
  /** Pesos per point when the sale was posted. */
  rate?: number;
  id: string;
  customerId: string;
  loungeId: string;
  points: number;
  kind: "welcome" | "earn" | "voucher" | "returned" | "correction" | "expired";
  receipt: string;
  bill: number;
  bookingId: string;
  voucherCode: string;
  note: string;
  at: number;
};

export type Voucher = {
  usedAt?: number;
  validatedBy?: string;
  endedAt?: number;
  endReason?: string;
  approvedAt?: number;
  /** A manager typed their PIN on the reception tablet. */
  approvedWithPin?: boolean;
  pinTries?: number;
  replacementFor?: string;
  settlementRate?: number;
  confirmedAt?: number;
  origins?: Record<string, number>;
  code: string;
  customerId: string;
  points: number;
  value: number;
  /** b: the customer made it in the app. a: a manual discount, always approved by a manager. */
  scenario: "a" | "b";
  confirmCode: string;
  status: "active" | "awaiting_customer" | "awaiting_approval" | "locked" | "used" | "expired";
  created: number;
  expires: number;
  loungeId: string;
  receipt: string;
  approvedBy: string;
  validated: number;
};

/** A discount line taken from a lounge's POS report. */
export type PosDiscount = { id: string; loungeId: string; receipt: string; value: number; day: string };

export type MessageType =
  | "welcome"
  | "confirmed"
  | "review"
  | "receipt"
  | "reminder"
  | "rescheduled"
  | "cancelled"
  | "refund"
  | "refund_credit"
  | "earned"
  | "redeemed"
  | "code"
  | "change_email"
  | "email_changed";

/** A message in both languages. Words in {braces} are filled in when it is sent. */
export type MessageWords = Record<"en" | "fil", { title: string; body: string }>;

export type Channel = "Email" | "Push" | "Messenger" | "SMS";

export type Message = {
  email?: string;
  source?: Booking["source"];
  deadline?: number;
  loungeId?: string;
  cost?: number;
  deliveredAt?: number;
  openedAt?: number;
  inboxOnly?: boolean;
  failedAt?: number;
  failureReason?: string;
  clickedAt?: number;
  segments?: number;
  fallbackStage?: "messenger" | "sms";
  id: string;
  customerId: string;
  bookingId: string;
  type: MessageType;
  vars: Record<string, string>;
  channel: Channel;
  status: "sent" | "delivered" | "opened" | "bounced" | "failed";
  fallback: boolean;
  /** A critical push that did not arrive. SMS goes out after five minutes. */
  waiting: boolean;
  read: boolean;
  at: number;
};

export type FeeOutcome = "credit" | "refund" | "forfeit";
export type Settings = {
  earlyOutcome: Exclude<FeeOutcome, "forfeit">;
  lateOutcome: FeeOutcome;
  noShowOutcome: FeeOutcome;
  waiveWalkIn: boolean;
  pointsBasis: "gross" | "net";
  launchDay: string;
  baselinePercent: number;
  asbirPercent: number;
  settlementDays: number;
  welcomeSponsor: string;
  settlementRate: number;
  flatFee: number;
  percentFee: number;
  longMinutes: number;
  highValue: number;
  freeCancelHours: number;
  holdMinutes: number;
  pesosPerPoint: number;
  pointValue: number;
  welcomePoints: number;
  voucherStep: number;
  voucherHours: number;
  approvalAbove: number;
  onlineMax: number;
  expiryMonths: number;
  smsCost: number;
};

export type TrackedEvent = { name: string; at: number; props: Record<string, string | number | boolean | string[]> };

export type Role = "admin" | "manager" | "reception" | "staff" | "clinical";

/** Someone who works in the app. Customers are separate. */
export type Account = {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** Empty for a superadmin, who sees every lounge. */
  loungeIds: string[];
  /** The person on the schedule, for staff and clinical roles. */
  staffId: string;
  status: "active" | "invited" | "off";
  invited: number;
  /** Managers approve large vouchers at the counter with this. */
  pin?: string;
  /** Last time they used the app, 0 for never. */
  seen: number;
};

export type LogArea = "Bookings" | "Customers" | "Points" | "Money" | "Settings" | "Access";
export type LogEntry = { id: string; at: number; accountId: string; who: string; area: LogArea; loungeId: string; text: string };

export type State = {
  /** The day this sample data was made. It starts over on a later day. */
  seededOn?: string;
  previewFailures?: { push?: boolean; messenger?: boolean };
  day: string;
  nextId: number;
  /** Who is signed in on the customer app and the staff app in this demo. */
  customerId: string;
  staffId: string;
  lounges: Lounge[];
  kinds: ServiceKind[];
  services: Service[];
  staff: Staff[];
  /** Which kinds of service can run at the same time, keyed "lashes+nails". */
  pairs: Record<string, boolean>;
  /** Lounges customers can combine in one visit, by pairKey of their ids. */
  loungePairs: Record<string, boolean>;
  customers: Customer[];
  bookings: Booking[];
  payments: Payment[];
  ledger: LedgerEntry[];
  vouchers: Voucher[];
  posDiscounts: PosDiscount[];
  resolved: Record<string, string>;
  messages: Message[];
  /** Messages the lounges have reworded. The rest use ours. */
  wording: Partial<Record<MessageType, MessageWords>>;
  settings: Settings;
  healthForm: HealthForm;
  accounts: Account[];
  /** Which sample account is using each staff view. */
  using: { desk: string; admin: string; group: string };
  log: LogEntry[];
  events: TrackedEvent[];
  reversedEvents?: TrackedEvent[];
  lang: "en" | "fil";
  utm: { source: string; medium: string; campaign: string };
  registration?: { id: string; email: string; began: number; source: "pwa" | "receptionist" };
  otp: { source?: "receptionist" | "pwa"; email: string; code: string; sentAt: number; firstSentAt: number; tries: number; sends: number; /** The customer whose email becomes this one. Such a code never signs anyone in. */ changeFor?: string } | null;
};
