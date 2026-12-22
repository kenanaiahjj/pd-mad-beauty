"use client";

import { Logo } from "@/components/logo";
import { Silk } from "../silk";
import { X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldGroup } from "@/components/ui/field";
import { SheetHandle } from "@/components/ui/sheet-handle";
import { act } from "@/lib/demo/act";
import { checkCode, CODE, findByEmail, register, sendCode, startRegistration } from "@/lib/demo/rules";
import { run, useDemo } from "@/lib/demo/store";
import { cn } from "@/lib/utils";
import { enter, type Turn, turnFrom } from "../motion";
import { useLang } from "../use-me";

/** Only addresses inside this app. */
const safeNext = (next: string | null) => (next && /^\/(?![/\\])/.test(next) && !/^\/(start|profile)/.test(next) ? next : "/");

const bigInput = "h-15 w-full min-w-0 rounded-full border border-border bg-muted px-6 text-[17px] outline-none transition-[background-color,border-color,box-shadow] duration-150 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

export function StartScreen() {
  const { state, now } = useDemo();
  const { lang, t } = useLang();
  const router = useRouter();
  const query = useSearchParams();
  const next = safeNext(query.get("next"));
  const [step, setStep] = useState<"hello" | "email" | "code" | "details">("hello");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [started, setStarted] = useState(0);
  const [form, setForm] = useState({ name: "", birthday: "", mobile: "", consent: false, marketing: false });
  const field = useRef<HTMLInputElement>(null);
  const sheet = useRef<HTMLFormElement>(null);
  const open = step !== "hello";

  /** Focus inside the tap, so phones open the keyboard with the sheet. */
  function go(to: typeof step, turn?: Turn) {
    flushSync(() => setStep(to));
    // Only between steps. Opening and closing already move the whole sheet.
    if (turn && sheet.current) enter(sheet.current, turnFrom(turn), 260);
    field.current?.focus({ preventScroll: true });
  }

  function send() {
    const result = act((s, at) => {
      if (step === "email") startRegistration(s, at, email, query.get("from") === "counter" ? "counter_qr" : "link", started || at);
      if (step === "email" && s.otp?.email === email.trim().toLowerCase() && !s.otp.changeFor && at - s.otp.sentAt < CODE.minutes * 60_000 && s.otp.tries < CODE.tries) return at;
      sendCode(s, at, email);
      return at;
    });
    if (!result.ok) return;
    if (!started) setStarted(result.value);
    setCode("");
    setError("");
    if (step === "code") field.current?.focus({ preventScroll: true });
    else go("code", "forward");
  }

  function verify() {
    const result = run((s, at) => {
      if (s.otp?.email !== email.trim().toLowerCase() || s.otp.changeFor) return { outcome: "expired", known: false };
      const outcome = checkCode(s, at, code);
      const customer = outcome === "ok" ? findByEmail(s, email) : undefined;
      if (customer) s.customerId = customer.id;
      return { outcome, known: !!customer };
    });
    if (!result.ok) return;
    const { outcome, known } = result.value;
    if (outcome === "ok") return known ? router.replace(next) : go("details", "forward");
    setCode("");
    setError(
      outcome === "wrong"
        ? t("That code isn’t right. Try again.", "Mali ang code. Subukan ulit.")
        : outcome === "locked"
          ? t("Too many tries. Send a new code.", "Sobra na sa subok. Magpadala ng bagong code.")
          : t("This code has expired. Send a new one.", "Expired na ang code. Magpadala ng bago."),
    );
    field.current?.focus({ preventScroll: true });
  }

  function finish() {
    const result = act((s, at) => {
      const id = register(s, at, { email, verified: true, language: lang, name: form.name, birthday: form.birthday, mobile: form.mobile.trim(), marketing: form.marketing });
      s.customerId = id;
    });
    if (result.ok) router.replace(`/welcome?next=${encodeURIComponent(next)}`);
  }

  const age = state.otp ? (now - state.otp.sentAt) / 1000 : CODE.resendSeconds;
  const wait = Math.ceil(CODE.resendSeconds - age);

  return (
    <main className="aurora flex min-h-dvh flex-col text-white">
      <Silk className="absolute inset-0 -z-10 size-full transition-opacity duration-500" />
      <div inert={open} className="flex grow flex-col items-center px-5 pt-[max(env(safe-area-inset-top),20px)] pb-[max(env(safe-area-inset-bottom),24px)]">
        <div className="flex grow flex-col items-center justify-center gap-7 text-center">
          <p className="rise">
            <Logo beauty className="w-34" />
          </p>
          <h1 className="rise font-heading text-[clamp(2rem,9.4vw,2.375rem)] leading-[1.04] font-medium tracking-[-0.03em] [--i:2]">
            <span className="block">{t("Your glow‑up,", "Ang glow‑up mo,")}</span>{" "}
            <span className="block">{t("booked.", "booked na.")}</span>
          </h1>
        </div>
        <div className="flex w-full flex-col gap-2">
          <button type="button" onClick={() => go("email")} className="h-15 w-full cursor-pointer rounded-full bg-white text-[17px] font-medium text-foreground transition-[scale] duration-150 outline-none focus-visible:ring-3 focus-visible:ring-white active:scale-[0.97]">{t("Continue with email", "Magpatuloy gamit ang email")}</button>
        </div>
        <div role="group" aria-label="Language" className="flex gap-1 pt-3">
          {([["en", "English"], ["fil", "Filipino"]] as const).map(([value, label]) => (
            <button key={value} type="button" aria-pressed={lang === value} onClick={() => run((s) => void (s.lang = value))} className="h-11 cursor-pointer rounded-full px-4 text-[15px] text-foreground transition-[scale] duration-150 active:scale-[0.97] outline-none focus-visible:ring-3 focus-visible:ring-white aria-pressed:font-medium aria-pressed:underline aria-pressed:underline-offset-6">{label}</button>
          ))}
        </div>
      </div>

      {/* The sheet stays mounted, so closing it slides back the way it came. */}
      <div
        inert={!open}
        data-sheet
        data-open={open || undefined}
        className="absolute inset-0 translate-y-full pt-[max(env(safe-area-inset-top),57px)] text-foreground transition-[translate] duration-250 ease-drawer data-open:translate-y-0 data-open:duration-450 motion-reduce:opacity-0 motion-reduce:data-open:opacity-100"
      >
        <span aria-hidden="true" className="mx-4.5 block h-10.5 rounded-t-[28px] bg-white/45" />
        <section aria-label={t("Sign in", "Mag-sign in")} className="relative -mt-8 h-[calc(100%-10px)] overflow-y-auto overscroll-contain rounded-t-(--radius-sheet) bg-card shadow-[0_32px_0_var(--card)] px-6 pt-10 pb-[max(env(safe-area-inset-bottom),32px)]">
          {/* No way back from the last step: the code is already used */}
          <SheetHandle className={cn("top-1.5", step === "details" && "hidden")} onClose={() => go("hello")} />
          {(step === "email" || step === "code") && (
            <Button variant="ghost" size="icon" className="absolute top-3 right-3 hover:bg-transparent [&_svg]:size-7! [&_svg]:rounded-full [&_svg]:bg-fill-strong [&_svg]:p-1.5 [&_svg]:text-muted-foreground" aria-label={step === "code" ? t("Change email", "Palitan ang email") : t("Close", "Isara")} onClick={() => (step === "code" ? go("email", "back") : go("hello"))}><X strokeWidth={2} /></Button>
          )}

          {step === "details" ? (
            <form ref={sheet} onSubmit={(e) => { e.preventDefault(); finish(); }}>
              <h2 className="display pb-8">{t("About you", "Tungkol sa iyo")}</h2>
              <FieldGroup>
                <TextField label={t("Name", "Pangalan")} required autoComplete="name" value={form.name} onChange={(name) => setForm({ ...form, name })} />
                <TextField label={t("Birthday (optional)", "Kaarawan (opsyonal)")} type="date" autoComplete="bday" max={state.day} value={form.birthday} onChange={(birthday) => setForm({ ...form, birthday })} />
                <TextField label={t("Mobile number (optional)", "Mobile number (opsyonal)")} type="tel" autoComplete="tel" value={form.mobile} onChange={(mobile) => setForm({ ...form, mobile })} hint={t("For backup reminders only", "Para lang sa backup na paalala")} />
                <label className="flex cursor-pointer items-start gap-3.5">
                  <Checkbox checked={form.consent} onCheckedChange={(v) => setForm({ ...form, consent: v === true })} />
                  <span>{t("I agree that MAD Beauty can keep my details for my visits and points.", "Pumapayag akong itago ng MAD Beauty ang detalye ko para sa mga visit at points ko.")}</span>
                </label>
                <details className="-mt-3 pl-10.5 text-sm">
                  <summary className="w-fit cursor-pointer list-none py-2 text-muted-foreground underline underline-offset-4 [&::-webkit-details-marker]:hidden">{t("Privacy notice", "Paunawa sa privacy")}</summary>
                  <p className="pt-2">{t("This preview stores your details, visits and points in this browser. Lounge staff use them for bookings and reminders. Marketing is optional. Use sample details only.", "Sa browser na ito naka-save ang detalye, mga pagbisita at puntos mo. Ginagamit ito ng staff para sa booking at paalala. Opsyonal ang mga alok. Gumamit lang ng halimbawang detalye.")}</p>
                </details>
                <label className="flex cursor-pointer items-start gap-3.5">
                  <Checkbox checked={form.marketing} onCheckedChange={(v) => setForm({ ...form, marketing: v === true })} />
                  <span>{t("News and offers (optional)", "Balita at offers (opsyonal)")}</span>
                </label>
                <Button size="cta" type="submit" className="mt-2" disabled={!form.name.trim() || !form.consent}>{t("Finish", "Tapusin")}</Button>
              </FieldGroup>
            </form>
          ) : step === "code" ? (
            <form ref={sheet} onSubmit={(e) => { e.preventDefault(); verify(); }}>
              <h2 className="display pr-12">{t("Check your email", "Tingnan ang email mo")}</h2>
              <p className="pt-2 text-muted-foreground">{t("Code sent to", "Ipinadala ang code sa")} <span className="break-all text-foreground">{email.trim()}</span></p>
              <input ref={field} value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }} autoComplete="one-time-code" inputMode="numeric" aria-label={t("6-digit code", "6-digit code")} aria-invalid={!!error} aria-describedby={error ? "code-error" : undefined} placeholder={t("6-digit code", "6-digit code")} className={cn(bigInput, "mt-8 tabular-nums", error && "shake")} />
              {error && <p id="code-error" role="alert" className="reveal px-6 pt-2 pb-1 text-[15px] text-destructive">{error}</p>}
              <Button size="cta" type="submit" className="mt-3" disabled={code.length < 6}>{t("Continue", "Magpatuloy")}</Button>
              <button type="button" disabled={wait > 0} onClick={send} className="mx-auto mt-3 flex h-11 items-center cursor-pointer rounded-full px-4 text-[15px] font-medium text-accent-foreground tabular-nums transition-[scale] duration-150 enabled:active:scale-[0.97] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:font-normal disabled:text-muted-foreground">
                {wait > 0 ? t(`Send again in ${wait}s`, `Ipadala ulit sa ${wait}s`) : t("Send a new code", "Magpadala ng bagong code")}
              </button>
              {state.otp && <p className="pt-3 text-center text-sm text-muted-foreground">Preview code: <strong className="font-medium text-foreground tabular-nums">{state.otp.code}</strong></p>}
              {age > 20 && (
                <p className="pt-3 text-center text-sm text-muted-foreground">
                  {t("No email? Check spam, or ask the receptionist.", "Walang email? Tingnan ang spam o magtanong sa receptionist.")}
                </p>
              )}
            </form>
          ) : (
            <form ref={sheet} onSubmit={(e) => { e.preventDefault(); send(); }}>
              <h2 className="display pr-12">{t("Your email", "Email mo")}</h2>
              <p className="pt-2 text-muted-foreground">{t("We’ll send a 6‑digit code.", "Magpapadala kami ng 6‑digit code.")}</p>
              <input ref={field} onFocus={() => !started && setStarted(Date.now())} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" placeholder={t("name@email.com", "name@email.com")} className={cn(bigInput, "mt-8")} />
              <Button size="cta" type="submit" className="mt-3" disabled={!email.trim()}>{t("Continue", "Magpatuloy")}</Button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
