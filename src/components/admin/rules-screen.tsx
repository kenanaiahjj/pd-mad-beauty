"use client";

import { useState } from "react";
import { PageTitle } from "@/components/app-shell";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/fluid/switch";
import { SelectField } from "@/components/select-field";
import { Choices } from "@/components/fluid/choices";
import { act } from "@/lib/demo/act";
import { pairKey, RuleError } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import type { Kind, Settings } from "@/lib/demo/types";
import { KIND } from "./services-screen";

const GROUPS: { title: string; note: string; fields: [keyof Settings, string][] }[] = [
  { title: "Reservation fees", note: "New customers, drips, long or high-value services, and anyone with a past no-show pay a fee.", fields: [["flatFee", "Flat fee (₱)"], ["percentFee", "Drips, long and high-value services (%)"], ["longMinutes", "Long service, from (minutes)"], ["highValue", "High-value service, from (₱)"]] },
  { title: "Booking", note: "", fields: [["holdMinutes", "Hold a time for (minutes)"], ["freeCancelHours", "Free cancel or move until (hours before)"], ["onlineMax", "Services per online booking"]] },
  { title: "Points", note: "Points post when the visit is completed.", fields: [["pesosPerPoint", "Pesos for 1 point (₱)"], ["pointValue", "1 point is worth (₱)"], ["welcomePoints", "Welcome points"], ["expiryMonths", "Expire after the last visit (months)"]] },
  { title: "Vouchers and messages", note: "", fields: [["voucherStep", "Voucher step (₱)"], ["voucherHours", "Voucher lasts (hours)"], ["approvalAbove", "Manager approves above (₱)"], ["smsCost", "Cost of one SMS (₱)"]] },
];

export function RulesScreen() {
  const { state: s } = useDemo();
  const optional = ["baselinePercent", "asbirPercent", "settlementDays"];
  const [form, setForm] = useState(() => Object.fromEntries(Object.entries(s.settings).map(([k, v]) => [k, v === -1 ? "" : String(v)])) as Record<keyof Settings, string>);
  function value(k: keyof Settings) {
    if (k === "waiveWalkIn") return form[k] === "true";
    if (typeof s.settings[k] === "string") return form[k];
    return form[k] === "" && optional.includes(k) ? -1 : Number(form[k]);
  }
  const changed = (Object.keys(form) as (keyof Settings)[]).filter((k) => value(k) !== s.settings[k]);
  function invalid(k: keyof Settings) {
    if (optional.includes(k) && !form[k]) return false;
    if (typeof s.settings[k] !== "number") return !form[k];
    const n = Number(form[k]);
    if (!form[k] || !Number.isFinite(n) || n < 0) return true;
    if (["onlineMax", "expiryMonths", "settlementDays", "welcomePoints"].includes(k) && !Number.isInteger(n)) return true;
    if (["percentFee", "asbirPercent", "baselinePercent"].includes(k) && n > 100) return true;
    return !optional.includes(k) && !["welcomePoints", "approvalAbove", "freeCancelHours", "flatFee", "percentFee", "smsCost"].includes(k) && n < 0.01;
  }
  const update = (key: keyof Settings) => (v: string) => setForm({ ...form, [key]: v });
  const outcomes = [{ value: "credit", label: "Store credit" }, { value: "refund", label: "Original payment method" }, { value: "forfeit", label: "Keep the fee" }];
  const kinds = Object.keys(KIND) as Kind[];
  return (
    <>
      <PageTitle title="Rules" accent="and pairs">
        <Button disabled={!changed.length} onClick={() => act((st) => { if (changed.some(invalid)) throw new RuleError("Check the highlighted numbers."); for (const k of changed) Object.assign(st.settings, { [k]: value(k) }); }, "Saved. New bookings use these rules.")}>Save rules</Button>
      </PageTitle>
      <div className="grid items-start gap-3 xl:grid-cols-2">
        {GROUPS.map((g) => (
          <Card key={g.title}>
            <CardHeader><CardTitle>{g.title}</CardTitle>{g.note && <CardDescription>{g.note}</CardDescription>}</CardHeader>
            <CardContent className="grid items-end gap-5 sm:grid-cols-2">
              {g.title === "Reservation fees" && (
                <Choices label="Flat fee options" className="sm:col-span-2" value={form.flatFee} onChange={(flatFee) => setForm({ ...form, flatFee })} options={[{ value: "200", label: "Flat ₱200" }, { value: "300", label: "Flat ₱300" }]} />
              )}
              {g.fields.map(([k, label]) => <TextField key={k} label={label} type="number" min="0" step="any" value={form[k]} onChange={(v) => setForm({ ...form, [k]: v })} error={invalid(k) ? "Enter a valid number." : undefined} />)}
            </CardContent>
          </Card>
        ))}
        <Card>
          <CardHeader><CardTitle>Fee outcomes</CardTitle><CardDescription>Lounge cancellations always return the remaining fee. Managers can refund unused credit on request.</CardDescription></CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <SelectField label="Early cancellation" options={outcomes.slice(0, 2)} value={form.earlyOutcome} onChange={update("earlyOutcome")} />
            <SelectField label="Late cancellation" options={outcomes} value={form.lateOutcome} onChange={update("lateOutcome")} />
            <SelectField label="No-show" options={outcomes} value={form.noShowOutcome} onChange={update("noShowOutcome")} />
            <Switch label="No fee for walk-ins, except drips" checked={form.waiveWalkIn === "true"} onToggle={() => update("waiveWalkIn")(String(form.waiveWalkIn !== "true"))} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Points and settlement</CardTitle><CardDescription>Count the fee once. Settlement uses the rate at redemption.</CardDescription></CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <SelectField label="Points basis" value={form.pointsBasis} onChange={update("pointsBasis")} options={[{ value: "net", label: "After discounts" }, { value: "gross", label: "Before discounts" }]} />
            <SelectField label="Welcome points issuer" value={form.welcomeSponsor} onChange={update("welcomeSponsor")} options={s.lounges.map(l => ({ value: l.id, label: l.name }))} />
            <TextField label="Settlement per point (₱)" type="number" step="0.01" value={form.settlementRate} onChange={update("settlementRate")} error={invalid("settlementRate") ? "Enter a positive rate." : undefined} />
          </CardContent>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader><CardTitle>Reporting and Asbir Pay</CardTitle><CardDescription>Leave unknown figures blank. Provider terms are for simulation only.</CardDescription></CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <TextField label="Launch date" type="date" value={form.launchDay} onChange={update("launchDay")} />
            {([["baselinePercent", "Baseline no-shows (%)"], ["asbirPercent", "Asbir Pay fee (%)"], ["settlementDays", "Settlement delay (days)"]] as const).map(([key, label]) =>
              <TextField key={key} label={label} type="number" step="any" placeholder="Unconfirmed" value={form[key]} onChange={update(key)} error={invalid(key) ? "Check this value." : undefined} />)}
          </CardContent>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader><CardTitle>Services that can run together</CardTitle><CardDescription>Two staff can work on one customer at the same time only for these pairs. Changes save at once.</CardDescription></CardHeader>
          <CardContent className="grid gap-x-10 gap-y-1 sm:grid-cols-2">
            {kinds.flatMap((a, i) => kinds.slice(i).map((b) => {
              const key = pairKey(a, b);
              return <Switch key={key} className="-mx-3 flex-row-reverse justify-between rounded-[14px] px-3" label={a === b ? `Two ${KIND[a].toLowerCase()} services` : `${KIND[a]} and ${KIND[b].toLowerCase()}`} checked={!!s.pairs[key]} onToggle={() => act((st) => void (st.pairs[key] = !st.pairs[key]))} />;
            }))}
          </CardContent>
        </Card>
      </div>
      <p className="px-3 pt-5 text-muted-foreground">These are the brief’s working defaults. The amounts still have to be finalized.</p>
    </>
  );
}
