"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { PageTitle } from "@/components/app-shell";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field";
import { Choices } from "@/components/fluid/choices";
import { NeedsMoving } from "@/components/needs-moving";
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
      <PageTitle title="Lounge details" accent="and hours" />
      <NeedsMoving />
      <Closures />
      <div className="grid items-start gap-3 xl:grid-cols-3">{state.lounges.map((l) => <LoungeForm key={l.id} lounge={l} />)}</div>
    </>
  );
}

function LoungeForm({ lounge }: { lounge: Lounge }) {
  const saved = loungeDetails(lounge);
  const [form, setForm] = useState(saved);
  const id = useId();
  const same = JSON.stringify(form) === JSON.stringify(saved);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: form.color }} />{form.name}</CardTitle>
        <CardDescription>Used everywhere in the app, so a rebrand is one change here.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => { e.preventDefault(); if (act((s) => saveLounge(s, lounge.id, form), "Saved").ok) setForm((f) => ({ ...f, name: f.name.trim(), short: f.short.trim(), address: f.address.trim(), phone: f.phone.trim(), otherHours: Object.fromEntries(Object.entries(f.otherHours).filter(([d]) => !f.closedDays.includes(Number(d)))) })); }}>
          <FieldGroup>
            <TextField label="Name" required value={form.name} onChange={(name) => setForm({ ...form, name })} />
            <TextField label="Short name" required value={form.short} onChange={(short) => setForm({ ...form, short })} />
            <TextField label="Address" hint="Customers see this and can open it in a map." value={form.address} onChange={(address) => setForm({ ...form, address })} />
            <TextField label="Phone" type="tel" hint="Customers can tap it to call." value={form.phone} onChange={(phone) => setForm({ ...form, phone })} />
            <TextField label="Colour" type="color" value={form.color} onChange={(color) => setForm({ ...form, color })} />
            <Field>
              <FieldLabel htmlFor={id}>Logo</FieldLabel>
              {/* eslint-disable-next-line @next/next/no-img-element -- an uploaded data address */}
              {form.logo && <img src={form.logo} alt={`${form.name} logo`} className="h-12 w-auto! self-start object-contain" />}
              <input
                id={id}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="max-w-full text-sm text-muted-foreground file:mr-3 file:h-10 file:cursor-pointer file:rounded-full file:border-0 file:bg-secondary file:px-4 file:font-medium file:text-foreground"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (file.size > 200_000) return void toast.error("Choose an image under 200 KB.");
                  const reader = new FileReader();
                  reader.onload = () => setForm((f) => ({ ...f, logo: String(reader.result) }));
                  reader.readAsDataURL(file);
                }}
              />
              <FieldDescription>PNG, JPEG or WebP, up to 200 KB.</FieldDescription>
              {form.logo && <Button type="button" variant="ghost" className="w-auto! self-start" onClick={() => setForm({ ...form, logo: "" })}>Remove logo</Button>}
            </Field>
            <div className="flex flex-wrap gap-3 *:min-w-40 *:flex-1">
              <TextField label="Opens" type="time" step="1800" required value={toInput(form.opens)} onChange={(v) => v && setForm({ ...form, opens: fromInput(v) })} />
              <TextField label="Closes" type="time" step="1800" required value={toInput(form.closes)} onChange={(v) => v && setForm({ ...form, closes: fromInput(v) })} />
            </div>
            <Field><FieldTitle>Closed every</FieldTitle><Choices multiple label="Closed every" value={form.closedDays.map(String)} onChange={(v) => setForm({ ...form, closedDays: v.map(Number).sort() })} options={WEEKDAYS.map((d, i) => ({ value: String(i), label: d }))} /></Field>
            <OtherDays label="Different hours on" off={form.closedDays} usual={form} value={form.otherHours} fields={[["opens", "Opens"], ["closes", "Closes"]]} onChange={(otherHours) => setForm({ ...form, otherHours })} />
            <Button type="submit" className="self-start" disabled={same || !form.name.trim() || !form.short.trim()}>Save</Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
