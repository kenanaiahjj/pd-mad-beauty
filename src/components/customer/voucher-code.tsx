"use client";

import { Qr } from "@/components/qr";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { stamp } from "@/lib/demo/time";
import type { Voucher } from "@/lib/demo/types";
import { useMe } from "./use-me";
import { VoucherTicket } from "./voucher-ticket";

/** The sheet staff scan. The QR stays flat and still under the ticket. */
export function VoucherCode({ voucher: v, open, onOpenChange }: { voucher?: Voucher; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { lang, t } = useMe();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {v && (
          <>
            <DialogHeader>
              <DialogTitle>{t("Show at the counter", "Ipakita sa counter")}</DialogTitle>
              <DialogDescription>{t("One use, until", "Isang gamit, hanggang")} {stamp(v.expires, lang)}</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center gap-5 pt-2 pb-4">
              <VoucherTicket value={v.value} glass label={v.scenario === "a" ? t("Discount", "Bawas") : "Voucher"} className="mb-1 w-44" />
              <Qr value={v.code} label={t("Voucher QR code", "Voucher QR code")} className="size-52 [@media(max-height:640px)]:size-40" />
              <p className="text-xl font-medium tracking-[0.02em]">{v.code}</p>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
