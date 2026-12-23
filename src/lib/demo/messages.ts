import type { Message, MessageType, MessageWords } from "./types.ts";

// The {words} are filled in when the message is shown. Filipino needs a native check before launch.
export const TEXT: Record<MessageType, MessageWords> = {
  welcome: {
    en: { title: "Welcome to MAD Beauty", body: "{points} welcome points are in your wallet." },
    fil: { title: "Welcome sa MAD Beauty", body: "Nasa wallet mo na ang {points} welcome points." },
  },
  code: {
    en: { title: "Your sign-in code", body: "Use {code} to sign in. It works for 10 minutes." },
    fil: { title: "Ang sign-in code mo", body: "Gamitin ang {code} para mag-sign in. 10 minuto lang ito gagana." },
  },
  change_email: {
    en: { title: "Confirm your new email", body: "Use {code} to sign in with this email from now on. It works for 10 minutes." },
    fil: { title: "I-confirm ang bagong email mo", body: "Gamitin ang {code} para ito na ang email mo sa pag-sign in. 10 minuto lang ito gagana." },
  },
  email_changed: {
    en: { title: "Your email was changed", body: "You now sign in to MAD Beauty with a different email. If this wasn’t you, call one of our lounges." },
    fil: { title: "Napalitan ang email mo", body: "Ibang email na ang gamit mo sa pag-sign in sa MAD Beauty. Kung hindi ikaw ito, tawagan ang isa sa mga lounge namin." },
  },
  confirmed: {
    en: { title: "Your visit is booked", body: "{service} at {lounge}, {when}." },
    fil: { title: "Naka-book na ang visit mo", body: "{service} sa {lounge}, {when}." },
  },
  review: {
    en: { title: "Waiting for your health check", body: "The nurse or doctor will check your {service} on {when} before it is confirmed." },
    fil: { title: "Hinihintay ang health check mo", body: "Titingnan muna ng nurse o doktor ang {service} mo sa {when} bago ito ma-confirm." },
  },
  receipt: {
    en: { title: "Reservation fee received", body: "{amount} paid for {service}. It comes off your bill at {lounge}." },
    fil: { title: "Natanggap ang reservation fee", body: "{amount} para sa {service}. Ibabawas ito sa bill mo sa {lounge}." },
  },
  reminder: {
    en: { title: "See you soon", body: "{service} at {lounge}, {when}." },
    fil: { title: "Kita tayo", body: "{service} sa {lounge}, {when}." },
  },
  rescheduled: {
    en: { title: "Your visit has moved", body: "{service} at {lounge} is now {when}." },
    fil: { title: "Nailipat ang visit mo", body: "Ang {service} sa {lounge} ay {when} na." },
  },
  cancelled: {
    en: { title: "Your visit was cancelled", body: "{service} at {lounge}, {when}." },
    fil: { title: "Na-cancel ang visit mo", body: "{service} sa {lounge}, {when}." },
  },
  refund: {
    en: { title: "Refund sent", body: "{amount} was refunded for {service}." },
    fil: { title: "Naipadala ang refund", body: "Na-refund ang {amount} para sa {service}." },
  },
  refund_credit: {
    en: { title: "Fee returned as store credit", body: "{amount} for {service} is now store credit. It pays your next reservation fee." },
    fil: { title: "Naging store credit ang fee", body: "Store credit na ang {amount} para sa {service}. Magagamit ito sa susunod mong reservation fee." },
  },
  earned: {
    en: { title: "You earned {points} points", body: "They are in your wallet." },
    fil: { title: "May {points} points ka", body: "Nasa wallet mo na." },
  },
  redeemed: {
    en: { title: "Points used", body: "{amount} came off your bill." },
    fil: { title: "Nagamit ang points", body: "Nabawas ang {amount} sa bill mo." },
  },
};

export function messageText(m: Pick<Message, "type" | "vars">, lang: "en" | "fil", wording: Partial<Record<MessageType, MessageWords>> = {}) {
  const fill = (text: string) => text.replace(/\{(\w+)\}/g, (_, key: string) => m.vars[key] ?? "");
  const { title, body } = (wording[m.type] ?? TEXT[m.type])[lang];
  return { title: fill(title), body: fill(body) };
}
