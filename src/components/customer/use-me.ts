"use client";

import { useDemo } from "@/lib/demo/store";

/** English or Filipino, side by side where the text is used. Filipino needs a native check before launch. */
export function useLang() {
  const { state } = useDemo();
  const me = state.customers.find((c) => c.id === state.customerId);
  const lang = me?.language ?? state.lang;
  return { lang, t: (en: string, fil: string) => (lang === "fil" ? fil : en) };
}

/** The signed-in customer. <CustomerGate> sends everyone else to /start. */
export function useMe() {
  const { state, now } = useDemo();
  const me = state.customers.find((c) => c.id === state.customerId);
  if (!me) throw new Error("useMe needs a signed-in customer");
  return { s: state, now, me, ...useLang() };
}
