"use client";

import { useState } from "react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { act } from "@/lib/demo/act";
import { checkCode, CODE, sendCode } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { useLang } from "./use-me";

/** Enter the emailed code in a dialog. Used in the wallet and at the counter. */
export function VerifyEmail({ open, onOpenChange, atCounter = false, onDone }: { open: boolean; onOpenChange: (open: boolean) => void; atCounter?: boolean; onDone?: () => void }) {
  const { state, now } = useDemo();
  const lang = useLang();
  const t = atCounter ? (en: string) => en : lang.t;
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const wait = state.otp ? Math.ceil(CODE.resendSeconds - (now - state.otp.sentAt) / 1000) : 0;

  function change(value: string) {
    setCode(value);
    setError("");
    if (value.length < 6) return;
    const result = act((s, at) => checkCode(s, at, value, atCounter));
    setCode("");
    if (result.ok && result.value === "ok") {
      onOpenChange(false);
      onDone?.();
    } else if (!result.ok) onOpenChange(false);
    else setError(result.value === "wrong" ? t("That code isn’t right. Try again.", "Mali ang code. Subukan ulit.") : t("Send a new code to try again.", "Magpadala ng bagong code para sumubok ulit."));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("Enter the 6-digit code", "Ilagay ang 6-digit code")}</DialogTitle>
          <DialogDescription>{state.otp?.email}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4 text-center">
          <InputOTP containerClassName={error ? "shake" : undefined} maxLength={6} value={code} onChange={change} autoFocus autoComplete="one-time-code" inputMode="numeric" aria-label={t("6-digit code", "6-digit code")} aria-invalid={!!error}>
            <InputOTPGroup>{[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} />)}</InputOTPGroup>
          </InputOTP>
          {error && <p role="alert" className="reveal text-destructive">{error}</p>}
          <Button variant="ghost" disabled={wait > 0 || !state.otp} onClick={() => act((s, at) => sendCode(s, at, s.otp!.email, atCounter ? "receptionist" : "pwa", s.otp!.changeFor))} className="tabular-nums">
            {wait > 0 ? t(`Send again in ${wait}s`, `Ipadala ulit sa ${wait}s`) : t("Send a new code", "Magpadala ng bagong code")}
          </Button>
          {state.otp && <p className="text-muted-foreground">{t("Preview only. Valid for 10 minutes. Code", "Demo lang. Valid nang 10 minuto ang code")} <strong className="font-medium text-foreground">{state.otp.code}</strong></p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
