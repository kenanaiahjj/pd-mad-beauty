"use client";

import { useState } from "react";
import { toast } from "sonner";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { act } from "@/lib/demo/act";
import { codeWaiting, requestEmailChange } from "@/lib/demo/rules";
import { useLang } from "./use-me";
import { VerifyEmail } from "./verify-email";

/** Asks for the new address, then for the code sent to it. Used by customers and at the counter. */
export function ChangeEmail({ customerId, email, atCounter = false, row }: { customerId: string; email: string; atCounter?: boolean; /** Shows as a line in a list, with this as its content. */ row?: React.ReactNode }) {
  const lang = useLang();
  const t = atCounter ? (en: string) => en : lang.t;
  const [step, setStep] = useState<"" | "email" | "code">("");
  const [next, setNext] = useState("");
  return (
    <>
      <Button type="button" variant={row ? "ghost" : "outline"} className={row ? "-mx-3 h-14 w-[calc(100%+24px)] justify-between gap-4 rounded-xl px-[11px] [--ring-offset:-2px] text-base font-normal hover:bg-transparent active:scale-100" : "self-start"} aria-label={row ? `${t("Change email", "Palitan ang email")}, ${email}` : undefined} onClick={() => { setNext(""); setStep("email"); }}>{row ?? t("Change email", "Palitan ang email")}</Button>
      <Dialog open={step === "email"} onOpenChange={(open) => !open && setStep("")}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Change email", "Palitan ang email")}</DialogTitle>
            <DialogDescription>
              {atCounter ? "We send a code to the new email. Ask the customer to read it to you." : t("We send a code to your new email to check it’s yours.", "Magpapadala kami ng code sa bagong email para matiyak na sa iyo ito.")}{" "}
              {t("Until then, nothing changes.", "Hangga’t hindi iyon nailalagay, walang magbabago.")}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              // The profile form is around this dialog in React, though not on the page
              e.stopPropagation();
              if (act((s, now) => codeWaiting(s, now, next, customerId) || requestEmailChange(s, now, customerId, next, atCounter ? "receptionist" : "pwa")).ok) setStep("code");
            }}
          >
            <FieldGroup>
              <p className="wrap-anywhere text-muted-foreground">{t("Now", "Ngayon")} · {email}</p>
              <TextField label={t("New email", "Bagong email")} type="email" lang={atCounter ? "en" : lang.lang} required autoComplete={atCounter ? "off" : "email"} value={next} onChange={setNext} />
              <Button size="cta" type="submit" disabled={!next.trim()}>{t("Send code", "Ipadala ang code")}</Button>
            </FieldGroup>
          </form>
        </DialogContent>
      </Dialog>
      <VerifyEmail open={step === "code"} onOpenChange={(open) => !open && setStep("")} atCounter={atCounter} onDone={() => toast.success(t("Email changed", "Napalitan ang email"))} />
    </>
  );
}
