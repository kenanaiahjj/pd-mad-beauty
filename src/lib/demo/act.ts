"use client";

import { toast } from "sonner";
import { record, type View } from "./log";
import { run, type Result } from "./store";
import type { State } from "./types";

const customerErrors: Record<string, string> = {
  "Enter a valid email.": "Maglagay ng wastong email.",
  "Enter a name.": "Maglagay ng pangalan.",
  "This email already has an account.": "May account na ang email na ito.",
  "Wait a moment before sending another code.": "Maghintay muna bago magpadala ulit ng code.",
  "This is already the email on the account.": "Ito na ang email sa account mo.",
  "Choose a service.": "Pumili ng serbisyo.",
  "Online bookings are for one lounge. Call us to combine lounges.": "Isang lounge lang sa online booking. Tawagan kami para pagsamahin ang mga lounge.",
  "Enter a mobile number like 0917 555 0101.": "Maglagay ng mobile number gaya ng 0917 555 0101.",
  "That service is not offered right now.": "Hindi available ang serbisyong iyon ngayon.",
  "That staff member doesn't do this service.": "Pumili ng ibang staff para sa serbisyong ito.",
  "These services can't be done at the same time.": "Hindi puwedeng pagsabayin ang mga serbisyong ito.",
  "Fill in the health form first.": "Sagutan muna ang form sa kalusugan.",
  "This visit doesn't need a health form.": "Hindi kailangan ng form sa kalusugan para sa visit na ito.",
  "Agree to share your answers first.": "Pumayag muna sa pagbabahagi ng mga sagot mo.",
  "That time was just taken. Choose another.": "May kumuha na ng oras na iyon. Pumili ng iba.",
  "This payment hold ran out. Choose another time.": "Lumipas na ang oras para magbayad. Pumili ng bagong oras.",
  "Choose a payment method for the balance.": "Piliin kung paano babayaran ang balanse.",
  "Store credit covers this fee.": "Sapat ang store credit mo para sa bayad na ito.",
  "This visit can't be cancelled.": "Hindi na puwedeng kanselahin ang visit na ito.",
  "This visit's time has come. Call the lounge to change it.": "Oras na ng visit na ito. Tawagan ang lounge para baguhin ito.",
  "This visit can't be moved.": "Hindi na puwedeng ilipat ang visit na ito.",
  "Verify your email before using points.": "I-verify muna ang email mo bago gumamit ng points.",
  "You don't have enough points.": "Kulang ang points mo.",
  "This discount has expired. Ask the receptionist to start again.": "Nag-expire na ang diskuwento. Magpatulong sa receptionist para ulitin ito.",
  "That code doesn't match the receptionist's screen.": "Hindi tugma ang code sa screen ng receptionist.",
};

function filipinoError(message: string) {
  if (message.endsWith(" not found.")) return "Hindi makita ang hinahanap mo.";
  return customerErrors[message] ?? message
    .replace(/^Online bookings can have up to (.+) services\.$/, "Hanggang $1 serbisyo lang sa online booking.")
    .replace(/^Visits can be moved up to (.+) hours before\.$/, "Puwedeng ilipat ang visit hanggang $1 oras bago ito.")
    .replace(/^Vouchers go up in steps of (.+)\.$/, "Tig-$1 ang dagdag sa halaga ng voucher.");
}

/** Runs a rule and tells the person what happened. With `undo`, the message has an Undo button. */
export function act<T>(rule: (s: State, now: number) => T, done?: string | ((value: T) => string), undo?: (s: State, now: number) => unknown): Result<T> {
  // Staff actions go in the activity log. Customers' own actions don't.
  const view = location.pathname.split("/")[1];
  const staff = ["desk", "me", "admin", "group"].includes(view);
  let filipino = false;
  const result = run((s, now) => {
    if (!staff) filipino = (s.customers.find((c) => c.id === s.customerId)?.language ?? s.lang) === "fil";
    const before = staff ? structuredClone(s) : null;
    const value = rule(s, now);
    if (before) record(before, s, now, view as View);
    return value;
  });
  if (!result.ok) toast.error(filipino ? filipinoError(result.error) : result.error);
  else if (done) toast.success(typeof done === "string" ? done : done(result.value), undo && { action: { label: "Undo", onClick: () => act(undo, "Undone") } });
  return result;
}
