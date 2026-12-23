"use client";

import { useState } from "react";
import { toast } from "sonner";
import { PageTitle } from "@/components/app-shell";
import { TextField } from "@/components/text-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldTitle } from "@/components/ui/field";
import { Choices } from "@/components/fluid/choices";
import { NeedsMoving } from "@/components/needs-moving";
import { useUnsaved } from "@/components/unsaved";
import { act } from "@/lib/demo/act";
import { loungeDetails, saveLounge } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { fromInput, toInput, WEEKDAYS } from "@/lib/demo/time";
import type { Lounge } from "@/lib/demo/types";
import { Closures } from "./closures";
import { OtherDays } from "./other-days";

export function LoungesScreen() {
  const { state } = useDemo();
  return (
    <>
      <PageTitle title="Lounges" />
      <NeedsMoving />
      <Closures />
      <div className="grid items-start gap-3 grid-cols-[repeat(auto-fit,minmax(min(20rem,100%),1fr))]">{state.lounges.map((l) => <LoungeForm key={l.id} lounge={l} />)}</div>
    </>
  );
}

function LoungeForm({ lounge }: { lounge: Lounge }) {
  const saved = loungeDetails(lounge);
  const [form, setForm] = useState(saved);
  const same = JSON.stringify(form) === JSON.stringify(saved);
  useUnsaved(!same);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: form.color }} />{form.name}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => { e.preventDefault(); if (act((s) => saveLounge(s, lounge.id, form), "Saved").ok) setForm((f) => ({ ...f, name: f.name.trim(), short: f.short.trim(), address: f.address.trim(), phone: f.phone.trim(), otherHours: Object.fromEntries(Object.entries(f.otherHours).filter(([d]) => !f.closedDays.includes(Number(d)))) })); }}>
          <FieldGroup>
            <TextField label="Name" required value={form.name} onChange={(name) => setForm({ ...form, name })} />
            <TextField label="Short name" required value={form.short} onChange={(short) => setForm({ ...form, short })} />
            <TextField label="Address" value={form.address} onChange={(address) => setForm({ ...form, address })} />
            <TextField label="Phone" type="tel" value={form.phone} onChange={(phone) => setForm({ ...form, phone })} />
            <TextField label="Colour" type="color" value={form.color} onChange={(color) => setForm({ ...form, color })} />
            <Field>
              <FieldTitle>Logo</FieldTitle>
              {/* eslint-disable-next-line @next/next/no-img-element -- an uploaded data address */}
              {form.logo && <img src={form.logo} alt={`${form.name} logo`} className="h-12 w-auto! self-start object-contain" />}
              <label className={buttonVariants({ variant: "secondary", className: "h-11 w-auto! cursor-pointer self-start has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring relative" })}>
              {form.logo ? "Replace logo" : "Choose logo"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (file.size > 200_000) return void toast.error("Choose an image under 200 KB.");
                  const reader = new FileReader();
                  reader.onload = () => setForm((f) => ({ ...f, logo: String(reader.result) }));
                  reader.readAsDataURL(file);
                }}
              />
              </label>
              <FieldDescription>Up to 200 KB</FieldDescription>
              {form.logo && <Button type="button" variant="ghost" className="w-auto! self-start" onClick={() => setForm({ ...form, logo: "" })}>Remove logo</Button>}
            </Field>
            <div className="flex flex-wrap gap-3 *:min-w-40 *:flex-1">
              <TextField label="Opens" type="time" step="1800" required value={toInput(form.opens)} onChange={(v) => v && setForm({ ...form, opens: fromInput(v) })} />
              <TextField label="Closes" type="time" step="1800" required value={toInput(form.closes)} onChange={(v) => v && setForm({ ...form, closes: fromInput(v) })} />
            </div>
            <Field><FieldTitle>Closed every</FieldTitle><Choices week multiple label="Closed every" value={form.closedDays.map(String)} onChange={(v) => setForm({ ...form, closedDays: v.map(Number).sort() })} options={WEEKDAYS.map((d, i) => ({ value: String(i), label: d }))} /></Field>
            <OtherDays label="Different hours on" off={form.closedDays} usual={form} value={form.otherHours} fields={[["opens", "Opens"], ["closes", "Closes"]]} onChange={(otherHours) => setForm({ ...form, otherHours })} />
            <Button type="submit" className="self-start" disabled={same || !form.name.trim() || !form.short.trim()}>Save</Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
