"use client";

import { useState } from "react";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { act } from "@/lib/demo/act";
import { confirmDiscount, peso } from "@/lib/demo/rules";
import { useMe } from "./use-me";

/** The customer approves a manual discount on their own phone. */
export function ConfirmDiscount() {
  const { s, me, t } = useMe();
  const [digits, setDigits] = useState("");
  const [hidden, setHidden] = useState("");
  const waiting = s.vouchers.find((x) => x.customerId === me.id && x.status === "awaiting_customer" && x.code !== hidden);
  // The last one stays on the sheet while it slides away.
  const [v, setV] = useState(waiting);
  if (waiting && waiting !== v) setV(waiting);
  return (
    <Dialog open={!!waiting} onOpenChange={(open) => !open && v && setHidden(v.code)}>
      {v && (
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t(`Use ${v.points} points?`, `Gamitin ang ${v.points} points?`)}</DialogTitle>
            <DialogDescription>
              {t(`${peso(v.value)} comes off your bill. Enter the 4 digits on the receptionist’s screen.`, `Ibabawas ang ${peso(v.value)} sa bill mo. Ilagay ang 4 digits na nasa screen ng receptionist.`)}
            </DialogDescription>
          </DialogHeader>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (act((st, now) => confirmDiscount(st, now, v.code, digits), t("Confirmed", "Kumpirmado")).ok) setDigits("");
            }}
          >
            <TextField label={t("4-digit code", "4-digit code")} inputMode="numeric" maxLength={4} autoComplete="off" value={digits} onChange={setDigits} />
            <Button size="cta" type="submit" disabled={digits.length < 4}>{t("Confirm", "Kumpirmahin")}</Button>
          </form>
        </DialogContent>
      )}
    </Dialog>
  );
}
