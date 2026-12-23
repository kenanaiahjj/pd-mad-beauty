"use client";

import { useState } from "react";
import { toast } from "sonner";
import { LoungeMark } from "@/components/lounge-mark";
import { PageTitle } from "@/components/app-shell";
import { TextField } from "@/components/text-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldTitle } from "@/components/ui/field";
import { Choices } from "@/components/fluid/choices";
import { NeedsMoving } from "@/components/needs-moving";
import { useUnsaved } from "@/components/unsaved";
import { act } from "@/lib/demo/act";
import { loungeInUse, removeLounge } from "@/lib/demo/catalog";
import { type LoungeDetails, loungeDetails, saveLounge } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { fromInput, toInput, WEEKDAYS } from "@/lib/demo/time";
import type { Lounge } from "@/lib/demo/types";
import { Closures } from "./closures";
import { OtherDays } from "./other-days";
import { PictureField } from "./picture-field";
import { LOUNGE_PICTURES } from "./pictures";

const blank: LoungeDetails = { name: "", short: "", color: "#8a5a2b", logo: "", mark: "", image: "orb", address: "", phone: "", opens: 600, closes: 1140, closedDays: [], otherHours: {} };

export function LoungesScreen() {
  const { state } = useDemo();
  const [adding, setAdding] = useState(false);
  return (
    <>
      <PageTitle title="Lounges"><Button variant="outline" disabled={adding} onClick={() => setAdding(true)}>Add lounge</Button></PageTitle>
      <NeedsMoving />
      <Closures />
      <div className="grid items-start gap-3 grid-cols-[repeat(auto-fit,minmax(min(20rem,100%),1fr))]">{adding && <LoungeForm onClose={() => setAdding(false)} />}{state.lounges.map((l) => <LoungeForm key={l.id} lounge={l} />)}</div>
    </>
  );
}

/** One lounge, or a new one when `lounge` is missing. */
function LoungeForm({ lounge, onClose }: { lounge?: Lounge; onClose?: () => void }) {
  const { state } = useDemo();
  const saved = lounge ? loungeDetails(lounge) : blank;
  const [form, setForm] = useState(saved);
  const same = JSON.stringify(form) === JSON.stringify(saved);
  useUnsaved(!same);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: form.color }} />{form.name || "New lounge"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => { e.preventDefault(); if (!act((s) => saveLounge(s, lounge?.id ?? "", form), lounge ? "Saved" : "Added. Give it services and staff next, then customers see it.").ok) return; if (!lounge) return onClose?.(); setForm((f) => ({ ...f, name: f.name.trim(), short: f.short.trim(), address: f.address.trim(), phone: f.phone.trim(), otherHours: Object.fromEntries(Object.entries(f.otherHours).filter(([d]) => !f.closedDays.includes(Number(d)))) })); }}>
          <FieldGroup>
            <TextField label="Name" required value={form.name} onChange={(name) => setForm({ ...form, name })} />
            <TextField label="Short name" hint="For the calendar and lists" required value={form.short} onChange={(short) => setForm({ ...form, short })} />
            <TextField label="Address" value={form.address} onChange={(address) => setForm({ ...form, address })} />
            <TextField label="Phone" type="tel" value={form.phone} onChange={(phone) => setForm({ ...form, phone })} />
            <TextField label="Colour" type="color" value={form.color} onChange={(color) => setForm({ ...form, color })} />
            <Field>
              <FieldTitle>Logo</FieldTitle>
              {(form.logo || form.mark) && <LoungeMark seal lounge={form} className="size-16! self-start" />}
              <label className={buttonVariants({ variant: "secondary", className: "h-11 w-auto! cursor-pointer self-start has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring relative" })}>
              {form.logo || form.mark ? "Replace logo" : "Choose logo"}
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
              {(form.logo || form.mark) && <Button type="button" variant="ghost" className="w-auto! self-start" onClick={() => setForm({ ...form, logo: "", mark: "" })}>Remove logo</Button>}
            </Field>
            <PictureField value={form.image} options={LOUNGE_PICTURES} onChange={(image) => setForm({ ...form, image })} />
            <div className="flex flex-wrap gap-3 *:min-w-40 *:flex-1">
              <TextField label="Opens" type="time" step="1800" required value={toInput(form.opens)} onChange={(v) => v && setForm({ ...form, opens: fromInput(v) })} />
              <TextField label="Closes" type="time" step="1800" required value={toInput(form.closes)} onChange={(v) => v && setForm({ ...form, closes: fromInput(v) })} />
            </div>
            <Field><FieldTitle>Closed every</FieldTitle><Choices week multiple label="Closed every" value={form.closedDays.map(String)} onChange={(v) => setForm({ ...form, closedDays: v.map(Number).sort() })} options={WEEKDAYS.map((d, i) => ({ value: String(i), label: d }))} /></Field>
            <OtherDays label="Different hours on" off={form.closedDays} usual={form} value={form.otherHours} fields={[["opens", "Opens"], ["closes", "Closes"]]} onChange={(otherHours) => setForm({ ...form, otherHours })} />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={same || !form.name.trim() || !form.short.trim()}>{lounge ? "Save" : "Add lounge"}</Button>
              {!lounge && <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>}
              {/* Only for one added by mistake: a lounge with visits or services has to stay */}
              {lounge && !loungeInUse(state, lounge.id) && <Button type="button" variant="destructive" onClick={() => act((s) => removeLounge(s, lounge.id), `${lounge.name} removed`, (s) => void s.lounges.push(lounge))}>Remove lounge</Button>}
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
