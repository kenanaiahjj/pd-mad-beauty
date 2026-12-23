"use client";

// Stands in for Asbir Pay's checkout page. When the real one is connected, delete this route:
// the pay screen will open Asbir Pay's address, and its webhook will do what `finish` does here.
import { Check, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Qr } from "@/components/qr";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { act } from "@/lib/demo/act";
import { failPayment, getLounge, payFee, peso } from "@/lib/demo/rules";
import { countdown } from "@/lib/demo/time";
import type { Method } from "@/lib/demo/types";
import { Panel } from "../screen";
import { useMe } from "../use-me";
import { NotFound } from "./not-found";

const PROCESSING_MS = 1600;
const RETURN_MS = 1400;
const methods: Method[] = ["GCash", "Maya", "QR Ph"];

export function AsbirPayScreen() {
  const { s, now, me, t } = useMe();
  const router = useRouter();
  const query = useSearchParams();
  const [working, setWorking] = useState(false);
  const b = s.bookings.find((x) => x.id === query.get("id") && x.customerId === me.id);
  const method = methods.find((m) => m === query.get("method")) ?? "GCash";
  if (!b) return <NotFound />;

  const id = b.id;
  const due = b.status === "pending_fee";
  const paid = !due && b.feeStatus === "paid";
  const amount = b.fee - Math.min(me.credit, b.fee);

  // Not tied to this page staying open: a real payment also goes through if the customer leaves.
  function finish(approved: boolean) {
    setWorking(true);
    const leave = (to: string) => location.pathname === "/asbir-pay" && router.replace(to);
    setTimeout(() => {
      const result = act((st, at) => (approved ? payFee : failPayment)(st, at, id, method));
      setWorking(false);
      if (approved && result.ok) setTimeout(() => leave(`/booked?id=${id}`), RETURN_MS);
      else leave(`/pay?id=${id}`);
    }, PROCESSING_MS);
  }

  return (
    <main className="flex min-h-dvh flex-col gap-2 bg-background pt-[max(env(safe-area-inset-top),20px)] pb-8">
      <header className="flex items-center justify-between px-5 pb-3">
        <h1 className="text-[17px] font-medium">Asbir Pay</h1>
        <Badge variant="warn">{t("Test mode", "Test mode")}</Badge>
      </header>
      <Panel className="flex flex-col items-center gap-2 py-8 text-center">
        <p className="text-muted-foreground">MAD Beauty, {getLounge(s, b.loungeId).name}</p>
        {due && <p className="font-heading text-4xl font-medium tracking-[-0.04em] tabular-nums">{peso(amount)}</p>}
        <p className="text-sm text-muted-foreground">{t("Reservation fee", "Reservation fee")} · {id}</p>
      </Panel>
      <div aria-live="polite">
        {paid ? (
          <Panel className="flex flex-col items-center gap-3 text-center">
            <Check aria-hidden="true" className="size-10 text-ok-foreground" />
            <h2 className="font-medium">{t("Payment received", "Natanggap ang bayad")}</h2>
            <Link href={`/booked?id=${id}`} replace className={buttonVariants({ variant: "secondary" })}>{t("Back to MAD Beauty", "Bumalik sa MAD Beauty")}</Link>
          </Panel>
        ) : !due || amount <= 0 ? (
          <Panel className="flex flex-col items-center gap-3 text-center">
            <h2 className="font-medium">{b.reason === "Fee not paid in time" ? t("Time ran out. You were not charged.", "Naubos ang oras. Wala kang binayaran.") : t("There is nothing to pay here", "Walang babayaran dito")}</h2>
            <Link href={`/pay?id=${id}`} replace className={buttonVariants({ variant: "secondary" })}>{t("Back to MAD Beauty", "Bumalik sa MAD Beauty")}</Link>
          </Panel>
        ) : working ? (
          <Panel className="flex flex-col items-center gap-3 text-center">
            <LoaderCircle aria-hidden="true" className="size-10 animate-spin text-muted-foreground motion-reduce:animate-none" />
            <h2 className="font-medium">{t(`Waiting for ${method}`, `Hinihintay ang ${method}`)}</h2>
          </Panel>
        ) : (
          <Panel className="flex flex-col gap-3">
            {method === "QR Ph" && <Qr value={`TEST-NOT-PAYABLE:${id}`} label={t("Sample QR code", "Halimbawang QR code")} className="mx-auto mb-2 size-44" />}
            <p className="pb-2 text-center text-muted-foreground">
              {method === "QR Ph"
                ? t("Sample code. Banking apps can’t pay it.", "Halimbawang code. Hindi mababayaran sa banking app.")
                : t(`${method} opens here`, `Dito magbubukas ang ${method}`)}
            </p>
            <Button size="cta" onClick={() => finish(true)}>{t("Approve", "Aprubahan")}</Button>
            <Button variant="outline" className="h-15 text-[17px]" onClick={() => finish(false)}>{t("Decline", "Tanggihan")}</Button>
            <Link href={`/pay?id=${id}`} replace className={buttonVariants({ variant: "ghost", className: "h-11 text-muted-foreground" })}>{t("Cancel", "Kanselahin")}</Link>
          </Panel>
        )}
      </div>
      <p className="px-8 pt-3 text-center text-sm text-muted-foreground">
        {due && <span className="block tabular-nums">{t("Time left", "Natitirang oras")} {countdown(b.holdUntil - now)}</span>}
        {t("Simulation. No money moves.", "Simulation lang. Walang perang gagalaw.")}
      </p>
    </main>
  );
}
