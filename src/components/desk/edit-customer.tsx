"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Choices } from "@/components/fluid/choices";
import { Switch } from "@/components/fluid/switch";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldTitle } from "@/components/ui/field";
import { act } from "@/lib/demo/act";
import { customerInUse, removeCustomer } from "@/lib/demo/catalog";
import { getCustomer, saveProfile } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";

/** The same details customers can change in their own app, for when they ask at the counter. Email has its own step, because the new one has to be confirmed. */
export function EditCustomer({ id, onRemoved }: { id: string; onRemoved: () => void }) {
  const { state: s } = useDemo();
  const c = getCustomer(s, id);
  const [open, setOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [form, setForm] = useState({ name: "", birthday: "", mobile: "", language: c.language, marketing: false });
  return (
    <>
      <Button variant="outline" aria-label={`Edit ${c.name}’s details`} onClick={() => { setForm({ name: c.name, birthday: c.birthday, mobile: c.mobile, language: c.language, marketing: c.marketing }); setOpen(true); }}>Edit</Button>
      <Dialog disablePointerDismissal open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit details</DialogTitle><DialogDescription>They see this in their app too</DialogDescription></DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); if (act((st, now) => saveProfile(st, now, id, form, "receptionist"), "Saved").ok) setOpen(false); }}>
            <FieldGroup>
              <TextField label="Name" required autoComplete="off" value={form.name} onChange={(name) => setForm({ ...form, name })} />
              <TextField label="Mobile number (optional)" type="tel" autoComplete="off" value={form.mobile} onChange={(mobile) => setForm({ ...form, mobile })} />
              <TextField label="Birthday (optional)" type="date" max={s.day} value={form.birthday} onChange={(birthday) => setForm({ ...form, birthday })} />
              <Field><FieldTitle>Language</FieldTitle><Choices label="Language" value={form.language} onChange={(v) => setForm({ ...form, language: v as "en" | "fil" })} options={[{ value: "en", label: "English" }, { value: "fil", label: "Filipino" }]} /></Field>
              <Switch className="flex-row-reverse justify-between px-0" label="Offers by email and Messenger" checked={form.marketing} onToggle={() => setForm({ ...form, marketing: !form.marketing })} />
              <Button size="cta" type="submit" disabled={!form.name.trim()}>Save</Button>
              {!customerInUse(s, id) && <Button type="button" variant="destructive" className="self-center" onClick={() => setRemoving(true)}>Remove customer</Button>}
            </FieldGroup>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={`Remove ${c.name}?`}
        note="For a double or mistaken sign-up. Their welcome points go too. This can’t be undone."
        action="Remove customer"
        onConfirm={() => { onRemoved(); act((st) => removeCustomer(st, id), `${c.name} removed`); }}
      />
    </>
  );
}
