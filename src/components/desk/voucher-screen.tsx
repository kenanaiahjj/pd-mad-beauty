"use client";

import { Glide } from "@/components/fluid/glide";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { PageTitle } from "@/components/app-shell";
import { Line } from "@/components/customer/screen";
import { ScanButton } from "@/components/scan-button";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { act } from "@/lib/demo/act";
import { approveWithPin, cancelVoucher, getCustomer, getLounge, peso, redeemVoucher, validateVoucher } from "@/lib/demo/rules";
import { deskLounge } from "@/lib/desk-lounge";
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
      <PageTitle title="Vouchers" />
      <div className="@container"><VoucherCounter code={code} /></div>
    </>
  );
}

/** Also shown in a panel, from a customer card or a sale. */
export function VoucherCounter({ code: given = "" }: { code?: string }) {
  const { state: s } = useDemo();
  const [code, setCode] = useState(given);
  const [loungeId, setLounge] = useState(() => deskLounge(s.lounges.map((l) => l.id)));
  const [open, setOpen] = useState(() => (s.vouchers.some((v) => v.code === code && v.status !== "active") ? code : ""));
  const [receipt, setReceipt] = useState("");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const v = s.vouchers.find((x) => x.code === open);
  const waiting = s.vouchers.filter((x) => ["locked", "awaiting_approval", "awaiting_customer"].includes(x.status));

  // Another voucher, another try
  function clearPin() {
    setPin("");
    setPinError("");
  }
  function approve() {
    const result = act((st, now) => approveWithPin(st, now, open, pin));
    setPin("");
    if (!result.ok) return;
    setPinError({ ok: "", wrong: "That PIN isn’t right.", locked: "Too many tries. Approve it in the manager view." }[result.value]);
  }

  function validate(value: string) {
    // A scan can come before the lounge is chosen
    if (!loungeId) return setCode(value);
    const result = act((st, now) => validateVoucher(st, now, value, loungeId), "Valid. The code is now locked.");
    if (result.ok) {
      setOpen(result.value);
      setCode("");
      setReceipt("");
      clearPin();
    }
  }

  return (
      <div className="grid items-start gap-3 @4xl:grid-cols-2 @4xl:grid-rows-[auto_1fr]">
        <Card>
          <CardContent>
            <form onSubmit={(e) => { e.preventDefault(); validate(code); }}>
              <FieldGroup>
                <div className="flex items-end gap-2">
                  <TextField label="Voucher code" placeholder="MB-" autoComplete="off" autoCapitalize="characters" value={code} onChange={setCode} />
                  <ScanButton label="Scan" onScan={validate} />
                </div>
                <SelectField label="Lounge" value={loungeId} onChange={setLounge} options={[...(loungeId ? [] : [{ value: "", label: "Choose" }]), ...s.lounges.map((l) => ({ value: l.id, label: l.name }))]} />
                <Button size="cta" type="submit" disabled={!code.trim() || !loungeId}>{!code.trim() ? "Enter a code" : loungeId ? "Validate" : "Choose a lounge"}</Button>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
        {v && (
          <Card className="@4xl:row-span-2">
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div><p className="font-heading text-4xl font-medium tracking-[-0.04em]">{peso(v.value)}</p><p className="pt-1 font-medium">{getCustomer(s, v.customerId).name}</p></div>
                <Badge variant={VOUCHER_STATUS[v.status].variant}>{v.endReason === "Released" ? "Released" : VOUCHER_STATUS[v.status].label}</Badge>
              </div>
              <div className="flex flex-col gap-3">
                <Line label="Code">{v.code}</Line>
                {v.loungeId && <Line label="Lounge">{getLounge(s, v.loungeId).name}</Line>}
                <Line label="Created">{stamp(v.created)}</Line>
                <Line label="Expires">{stamp(v.expires)}</Line>
                {v.status === "used" && <Line label="Receipt">{v.receipt}</Line>}
                {v.status === "awaiting_approval" && <Line label="Needs a manager">{v.scenario === "a" ? "Manual discount" : `Over ${peso(s.settings.approvalAbove)}`}</Line>}
              </div>
              {v.status === "awaiting_customer" && <div className="border-t pt-5"><p className="text-muted-foreground">Code for the customer’s app</p><p className="font-heading text-4xl font-medium tracking-[0.08em] tabular-nums">{v.confirmCode}</p></div>}
              {v.status === "awaiting_approval" && (
                <form className="flex flex-col gap-4 border-t pt-5" onSubmit={(e) => { e.preventDefault(); approve(); }}>
                  <TextField label="Manager PIN" type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={pin} onChange={(value) => { setPin(value.replace(/\D/g, "")); setPinError(""); }} error={pinError || undefined} hint={`Preview PIN ${s.accounts.find((a) => a.role === "manager" && a.pin && a.loungeIds.includes(v.loungeId))?.pin ?? "not set"}`} />
                  <Button size="cta" type="submit" disabled={pin.length < 4}>Approve</Button>
                </form>
              )}
              {v.status === "locked" && (
                <form className="flex flex-col gap-4 border-t pt-5" onSubmit={(e) => { e.preventDefault(); act((st, now) => redeemVoucher(st, now, v.code, receipt), (change) => change ? `Marked as used. ${Math.abs(change)} points taken off this sale.` : "Marked as used"); }}>
                  <p className="font-medium">Take {peso(v.value)} off in the POS first</p>
                  <TextField label="POS receipt number" required autoComplete="off" value={receipt} onChange={setReceipt} />
                  <Button size="cta" type="submit" disabled={!receipt.trim()}>Mark as used</Button>
                </form>
              )}
              {v.status === "expired" && <p>{v.endReason || "Expired"}. The points went back to the customer.</p>}
              {v.scenario === "b" && (v.status === "locked" || v.status === "awaiting_approval") && (
                <Button variant="ghost" onClick={() => {
                  if (act((st, now) => cancelVoucher(st, now, v.code), "Validation cancelled").ok) {
                    setCode("");
                    setReceipt("");
                  }
                }}>Cancel and return points</Button>
              )}
            </CardContent>
          </Card>
        )}
        <Card className="gap-3">
          <CardHeader><CardTitle>Not finished {waiting.length > 0 && <span className="font-normal text-muted-foreground">{waiting.length}</span>}</CardTitle></CardHeader>
          <CardContent className="flex flex-col">
            <Glide className="flex flex-col">{waiting.map((x) => (
              <button key={x.code} data-glide type="button" onClick={() => { setOpen(x.code); setReceipt(""); clearPin(); }} className="row flex min-h-14 cursor-pointer flex-wrap items-center gap-3 text-left">
                <span className="grow"><span className="block font-medium">{peso(x.value)}, {getCustomer(s, x.customerId).name}</span><span className="block text-sm text-muted-foreground">{x.code}, {stamp(x.validated)}</span></span>
                <Badge variant={VOUCHER_STATUS[x.status].variant}>{VOUCHER_STATUS[x.status].label}</Badge>
              </button>
            ))}</Glide>
            {!waiting.length && <p className="text-muted-foreground">Nothing waiting.</p>}
          </CardContent>
        </Card>
      </div>
  );
}
