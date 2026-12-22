"use client";

import { Glide } from "@/components/fluid/glide";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { PageTitle } from "@/components/app-shell";
import { ScanButton } from "@/components/scan-button";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { act } from "@/lib/demo/act";
import { cancelVoucher, getCustomer, getLounge, peso, redeemVoucher, validateVoucher } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { stamp } from "@/lib/demo/time";

export const VOUCHER_STATUS = {
  active: { label: "Not validated", variant: "secondary" },
  awaiting_customer: { label: "Waiting for customer", variant: "warn" },
  awaiting_approval: { label: "Waiting for manager", variant: "warn" },
  locked: { label: "Needs receipt", variant: "warn" },
  used: { label: "Used", variant: "ok" },
  expired: { label: "Expired", variant: "bad" },
} as const;

export function VoucherScreen() {
  const code = useSearchParams().get("code") ?? "";
  return (
    <>
      <PageTitle title="Use" accent="a voucher" />
      <div className="@container"><VoucherCounter code={code} /></div>
    </>
  );
}

/** Also shown in a panel, from a customer card or a sale. */
export function VoucherCounter({ code: given = "" }: { code?: string }) {
  const { state: s } = useDemo();
  const [code, setCode] = useState(given);
  const [loungeId, setLounge] = useState(s.lounges[0].id);
  const [open, setOpen] = useState(() => (s.vouchers.some((v) => v.code === code && v.status !== "active") ? code : ""));
  const [receipt, setReceipt] = useState("");
  const v = s.vouchers.find((x) => x.code === open);
  const waiting = s.vouchers.filter((x) => ["locked", "awaiting_approval", "awaiting_customer"].includes(x.status));

  function validate(value: string) {
    const result = act((st, now) => validateVoucher(st, now, value, loungeId), "Valid. The code is now locked.");
    if (result.ok) {
      setOpen(result.value);
      setCode("");
      setReceipt("");
    }
  }

  return (
      <div className="grid items-start gap-3 @4xl:grid-cols-2 @4xl:grid-rows-[auto_1fr]">
        <Card>
          <CardContent>
            <form onSubmit={(e) => { e.preventDefault(); validate(code); }}>
              <FieldGroup>
                <SelectField label="Lounge" value={loungeId} onChange={setLounge} options={s.lounges.map((l) => ({ value: l.id, label: l.name }))} />
                <div className="flex items-end gap-2">
                  <TextField label="Voucher code" placeholder="MB-" autoComplete="off" autoCapitalize="characters" value={code} onChange={setCode} />
                  <ScanButton label="Scan voucher" onScan={validate} />
                </div>
                <Button size="cta" type="submit" disabled={!code.trim()}>Validate</Button>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
        {v && (
          <Card className="@4xl:row-span-2">
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div><p className="font-heading text-4xl font-medium tracking-[-0.04em]">{peso(v.value)}</p><p className="pt-1 text-muted-foreground">{getCustomer(s, v.customerId).name}, {v.code}{v.loungeId && `, ${getLounge(s, v.loungeId).name}`}</p></div>
                <Badge variant={VOUCHER_STATUS[v.status].variant}>{v.endReason === "Released" ? "Released" : VOUCHER_STATUS[v.status].label}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">Created {stamp(v.created)}<br />Expires {stamp(v.expires)}</p>
              {v.scenario === "b" && (v.status === "locked" || v.status === "awaiting_approval") && (
                <Button variant="outline" onClick={() => {
                  if (act((st, now) => cancelVoucher(st, now, v.code), "Validation cancelled").ok) {
                    setCode("");
                    setReceipt("");
                  }
                }}>Cancel and return points</Button>
              )}
              {v.status === "awaiting_approval" && <p>{v.scenario === "a" ? "Every manual discount needs a manager." : `Vouchers over ${peso(s.settings.approvalAbove)} need a manager.`} This updates when it is approved.</p>}
              {v.status === "awaiting_customer" && <p>The customer enters {v.confirmCode} in their app.</p>}
              {v.status === "locked" && (
                <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); act((st, now) => redeemVoucher(st, now, v.code, receipt), (change) => change ? `Marked as used. ${Math.abs(change)} points taken off this sale.` : "Marked as used"); }}>
                  <p>1. Key {peso(v.value)} into the POS as a discount. 2. Type the receipt number here.</p>
                  <TextField label="POS receipt number" required autoComplete="off" value={receipt} onChange={setReceipt} />
                  <Button size="cta" type="submit" disabled={!receipt.trim()}>Mark as used</Button>
                </form>
              )}
              {v.status === "used" && <p>Used on receipt {v.receipt}.</p>}
              {v.status === "expired" && <p>{v.endReason || "Expired"}. The points went back to the customer.</p>}
            </CardContent>
          </Card>
        )}
        <Card>
          <CardHeader><CardTitle>Not finished</CardTitle></CardHeader>
          <CardContent className="flex flex-col">
            <Glide className="flex flex-col">{waiting.map((x) => (
              <button key={x.code} data-glide type="button" onClick={() => { setOpen(x.code); setReceipt(""); }} className="row flex min-h-14 cursor-pointer flex-wrap items-center gap-3 text-left">
                <span className="grow"><span className="block font-medium">{peso(x.value)}, {getCustomer(s, x.customerId).name}</span><span className="block text-sm text-muted-foreground">{x.code}, {stamp(x.validated)}</span></span>
                <Badge variant={VOUCHER_STATUS[x.status].variant}>{VOUCHER_STATUS[x.status].label}</Badge>
              </button>
            ))}</Glide>
            {!waiting.length && <p className="text-muted-foreground">Every voucher has a receipt.</p>}
          </CardContent>
        </Card>
      </div>
  );
}
