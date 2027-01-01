"use client";

import { useId, useState } from "react";
import { PageTitle } from "@/components/app-shell";
import { DateInput } from "@/components/date-input";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/fluid/switch";
import { SelectField } from "@/components/select-field";
import { Choices } from "@/components/fluid/choices";
import { useUnsaved } from "@/components/unsaved";
import { act } from "@/lib/demo/act";
import { pairKey, RuleError, saveRules } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import type { Settings } from "@/lib/demo/types";
import { kindName } from "@/lib/demo/catalog";

const GROUPS: { title: string; note: string; fields: [keyof Settings, string, string][] }[] = [
  { title: "Reservation fees", note: "Flat for new customers and past no-shows. A percentage for drips, long and high-value services.", fields: [["flatFee", "Flat fee", "₱"], ["percentFee", "Percentage", "%"], ["longMinutes", "Long service, from", "min"], ["highValue", "High-value service, from", "₱"]] },
  { title: "Booking", note: "", fields: [["holdMinutes", "Hold an unpaid time", "min"], ["freeCancelHours", "Free changes until", "h before"], ["onlineMax", "Services per online booking", ""]] },
  { title: "Points", note: "", fields: [["pesosPerPoint", "Spend for 1 point", "₱"], ["pointValue", "1 point is worth", "₱"], ["welcomePoints", "Welcome points", ""], ["expiryMonths", "Expire after last visit", "months"]] },
  { title: "Vouchers and messages", note: "", fields: [["voucherStep", "Voucher step", "₱"], ["voucherHours", "Voucher lasts", "hours"], ["approvalAbove", "Manager approves above", "₱"], ["smsCost", "Cost of one SMS", "₱"]] },
];

/** One rule: what it is on the left, its control on the right. */
function Rule({ label, id, error, children }: { label: string; id?: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 border-t py-1.5 first:border-0">
      <label htmlFor={id} className="min-w-0 flex-1">{label}</label>
      {children}
      {error && <p id={`${id}-note`} className="basis-full pt-1 text-right text-sm text-bad-foreground">{error}</p>}
    </div>
  );
}

function NumberRule({ label, unit, value, onChange, error, placeholder }: { label: string; unit: string; value: string; onChange: (v: string) => void; error?: string; placeholder?: string }) {
  const id = useId();
  return (
    <Rule label={label} id={id} error={error}>
      <span className="flex items-center gap-2 text-muted-foreground">
        {unit === "₱" && unit}
        <Input id={id} type="number" min="0" step="any" placeholder={placeholder} aria-invalid={!!error || undefined} aria-describedby={error ? `${id}-note` : undefined} value={value} onChange={(e) => onChange(e.target.value)} className={`h-11 rounded-full px-4 text-right text-foreground tabular-nums ${placeholder ? "w-32" : "w-24"}`} />
        <span className="w-14 text-sm">{unit !== "₱" && unit}</span>
      </span>
    </Rule>
  );
}

const asForm = (settings: Settings) => Object.fromEntries(Object.entries(settings).map(([k, v]) => [k, v === -1 ? "" : String(v)])) as Record<keyof Settings, string>;

export function RulesScreen() {
  const { state: s } = useDemo();
  const optional = ["baselinePercent", "asbirPercent", "settlementDays"];
  const [form, setForm] = useState(() => asForm(s.settings));
  function value(k: keyof Settings) {
    if (k === "waiveWalkIn") return form[k] === "true";
    if (typeof s.settings[k] === "string") return form[k];
    return form[k] === "" && optional.includes(k) ? -1 : Number(form[k]);
  }
  const changed = (Object.keys(form) as (keyof Settings)[]).filter((k) => value(k) !== s.settings[k]);
  const [pairs, setPairs] = useState(s.pairs);
  const kinds = s.kinds.map((k) => k.id);
  const pairKeys = kinds.flatMap((a, i) => kinds.slice(i).map((b) => pairKey(a, b)));
  const [loungePairs, setLoungePairs] = useState(s.loungePairs);
  const lounges = s.lounges.flatMap((a, i) => s.lounges.slice(i + 1).map((b) => ({ key: pairKey(a.id, b.id), label: `${a.name} and ${b.name}` })));
  const dirty = changed.length > 0 || lounges.some(({ key }) => !!loungePairs[key] !== !!s.loungePairs[key]) || pairKeys.some((k) => !!pairs[k] !== !!s.pairs[k]);
  useUnsaved(dirty);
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
  const outcomes = [{ value: "credit", label: "Store credit" }, { value: "refund", label: "Refund" }, { value: "forfeit", label: "Keep the fee" }];
  function save() {
    act((st) => {
      if (changed.some(invalid)) throw new RuleError("Check the highlighted numbers.");
      saveRules(st, Object.fromEntries(changed.map((k) => [k, value(k)])), pairs, loungePairs);
    }, "Saved. New bookings use these rules.");
  }
  function discard() {
    setForm(asForm(s.settings));
    setPairs(s.pairs);
    setLoungePairs(s.loungePairs);
  }
  return (
    <>
      <PageTitle title="Rules" note="Draft amounts" />
      <div className="@container"><div className="gap-3 *:mb-3 *:break-inside-avoid @min-[54rem]:columns-2">
        {GROUPS.map((g) => (
          <Card key={g.title} className="gap-3">
            <CardHeader><CardTitle>{g.title}</CardTitle>{g.note && <CardDescription>{g.note}</CardDescription>}</CardHeader>
            <CardContent>
              {g.title === "Reservation fees" && (
                <Choices label="Flat fee options" className="pt-2 pb-3" value={form.flatFee} onChange={(flatFee) => setForm({ ...form, flatFee })} options={[{ value: "200", label: "Flat ₱200" }, { value: "300", label: "Flat ₱300" }]} />
              )}
              {g.fields.map(([k, label, unit]) => <NumberRule key={k} label={label} unit={unit} value={form[k]} onChange={update(k)} error={invalid(k) ? "Enter a valid number." : undefined} />)}
            </CardContent>
          </Card>
        ))}
        <Card className="gap-3">
          <CardHeader><CardTitle>What happens to the fee</CardTitle><CardDescription>If the lounge cancels, it always goes back</CardDescription></CardHeader>
          <CardContent>
            <Rule label="Early cancellation"><SelectField compact className="w-52" label="Early cancellation" options={outcomes.slice(0, 2)} value={form.earlyOutcome} onChange={update("earlyOutcome")} /></Rule>
            <Rule label="Late cancellation"><SelectField compact className="w-52" label="Late cancellation" options={outcomes} value={form.lateOutcome} onChange={update("lateOutcome")} /></Rule>
            <Rule label="No-show"><SelectField compact className="w-52" label="No-show" options={outcomes} value={form.noShowOutcome} onChange={update("noShowOutcome")} /></Rule>
            <Switch className="min-h-14 flex-row-reverse justify-between border-t px-0" label="No fee for walk-ins, except drips" checked={form.waiveWalkIn === "true"} onToggle={() => update("waiveWalkIn")(String(form.waiveWalkIn !== "true"))} />
          </CardContent>
        </Card>
        <Card className="gap-3">
          <CardHeader><CardTitle>Settlement between lounges</CardTitle></CardHeader>
          <CardContent>
            <Rule label="Points count"><SelectField compact className="w-52" label="Points count" value={form.pointsBasis} onChange={update("pointsBasis")} options={[{ value: "net", label: "After discounts" }, { value: "gross", label: "Before discounts" }]} /></Rule>
            <Rule label="Welcome points paid by"><SelectField compact className="w-52" label="Welcome points paid by" value={form.welcomeSponsor} onChange={update("welcomeSponsor")} options={s.lounges.map(l => ({ value: l.id, label: l.name }))} /></Rule>
            <NumberRule label="Rate per point" unit="₱" value={form.settlementRate} onChange={update("settlementRate")} error={invalid("settlementRate") ? "Enter a positive rate." : undefined} />
          </CardContent>
        </Card>
        <Card className="gap-3">
          <CardHeader><CardTitle>Reports and Asbir Pay</CardTitle><CardDescription>Leave blank if unknown</CardDescription></CardHeader>
          <CardContent>
            <Rule label="Launch date" id="launch-day"><DateInput id="launch-day" value={form.launchDay} onChange={(e) => update("launchDay")(e.target.value)} className="h-11 w-44 rounded-full px-4" /></Rule>
            {([["baselinePercent", "No-shows before launch", "%"], ["asbirPercent", "Asbir Pay charge", "%"], ["settlementDays", "Asbir Pay pays out after", "days"]] as const).map(([key, label, unit]) =>
              <NumberRule key={key} label={label} unit={unit} placeholder="Unknown" value={form[key]} onChange={update(key)} error={invalid(key) ? "Check this value." : undefined} />)}
          </CardContent>
        </Card>
        <Card className="gap-3">
          <CardHeader><CardTitle>Can be done at the same time</CardTitle><CardDescription>By two staff on one customer</CardDescription></CardHeader>
          <CardContent className="grid gap-x-10 gap-y-1">
            {kinds.flatMap((a, i) => kinds.slice(i).map((b) => {
              const key = pairKey(a, b);
              return <Switch key={key} className="-mx-3 flex-row-reverse justify-between rounded-lg px-3" label={a === b ? `Two from ${kindName(s, a)}` : `${kindName(s, a)} and ${kindName(s, b).toLowerCase()}`} checked={!!pairs[key]} onToggle={() => setPairs({ ...pairs, [key]: !pairs[key] })} />;
            }))}
          </CardContent>
        </Card>
        {lounges.length > 0 && <Card className="gap-3">
          <CardHeader><CardTitle>Lounges customers can combine</CardTitle><CardDescription>One visit, at the same time</CardDescription></CardHeader>
          <CardContent className="grid gap-y-1">
            {lounges.map(({ key, label }) => <Switch key={key} className="-mx-3 flex-row-reverse justify-between rounded-lg px-3" label={label} checked={!!loungePairs[key]} onToggle={() => setLoungePairs({ ...loungePairs, [key]: !loungePairs[key] })} />)}
          </CardContent>
        </Card>}
      </div></div>
      {/* The page is long, so saving follows the changes */}
      {dirty && (
        <div role="group" aria-label="Unsaved changes" className="sticky bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 ml-auto flex w-fit items-center gap-2 rounded-full bg-popover p-2 pl-5 shadow-(--shadow-float)">
          <span className="pr-2 max-sm:sr-only">Not saved yet</span>
          <Button variant="ghost" onClick={discard}>Discard</Button>
          <Button onClick={save}>Save rules</Button>
        </div>
      )}
    </>
  );
}
