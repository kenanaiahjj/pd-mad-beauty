// Manila is UTC+8 all year, so days and minutes are worked out without a time zone library.
const OFFSET = 8 * 3_600_000;
export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

export const dayOf = (ms: number) => new Date(ms + OFFSET).toISOString().slice(0, 10);
export const minuteOf = (ms: number) => Math.floor(((ms + OFFSET) % DAY) / 60_000);
export const toMs = (day: string, minute: number) => Date.parse(`${day}T00:00:00Z`) - OFFSET + minute * 60_000;
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();

export function clock(minute: number) {
  const h = Math.floor(minute / 60);
  return `${h % 12 || 12}:${String(minute % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

type Lang = "en" | "fil";
const format = (day: string, lang: Lang, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(lang === "fil" ? "fil-PH" : "en-GB", { timeZone: "UTC", ...options }).format(new Date(`${day}T00:00:00Z`));

export const longDay = (day: string, lang: Lang = "en") => format(day, lang, { weekday: "long" });
export const shortDay = (day: string, lang: Lang = "en") => format(day, lang, { weekday: "short" });
export const dateLabel = (day: string, lang: Lang = "en") => format(day, lang, { weekday: "short", day: "numeric", month: "short" });
export const fullDate = (day: string, lang: Lang = "en") => format(day, lang, { day: "numeric", month: "long" });
/** With the year: birthdays, launch date, closures. */
export const dateWithYear = (day: string, lang: Lang = "en") => format(day, lang, { day: "numeric", month: "short", year: "numeric" });
export const stamp = (ms: number, lang: Lang = "en") => `${dateLabel(dayOf(ms), lang)}, ${clock(minuteOf(ms))}`;
export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Minutes and seconds left, for hold timers. */
export function countdown(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
export const toInput = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
export const fromInput = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
