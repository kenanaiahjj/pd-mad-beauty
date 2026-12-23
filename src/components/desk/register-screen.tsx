"use client";

import { useEffect } from "react";
import { recordMemberQr } from "@/lib/demo/rules";
import { run } from "@/lib/demo/store";

import { useDemo } from "@/lib/demo/store";
import { useState } from "react";
import { usePanels } from "@/components/panels";
import { VerifyEmail } from "@/components/customer/verify-email";
import { Line } from "@/components/customer/screen";
import { PrivacyNotice } from "@/components/customer/privacy-notice";
import { Qr, memberCode } from "@/components/qr";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/fluid/checkbox";
import { FieldGroup } from "@/components/ui/field";
import { useUnsaved } from "@/components/unsaved";
import { act } from "@/lib/demo/act";
import { cleanMobile, findByEmail, register, RuleError, sendCode, startRegistration } from "@/lib/demo/rules";

/** Shown in a panel. With `onDone`, another panel is waiting for the new customer. */
export function Register({ onDone }: { onDone?: (id: string) => void }) {
  const { state } = useDemo();
  const { swap } = usePanels();
  const [saved, setSaved] = useState("");
  useEffect(() => {
    if (!saved) return;
    const frame = requestAnimationFrame(() => run((s, at) => recordMemberQr(s, at, saved)));
    return () => cancelAnimationFrame(frame);
  }, [saved]);
  const customer = state.customers.find((c) => c.id === saved);
  const [email, setEmail] = useState("");
  const [began, setBegan] = useState(0);
  const [form, setForm] = useState({ name: "", email: "", mobile: "", birthday: "", consent: false, marketing: false });
  const [verifying, setVerifying] = useState(false);

  useUnsaved(!saved && !!(form.name || form.email || form.mobile || form.birthday));

  function save(verified: boolean) {
    const result = act(
      (s, now) => {
        startRegistration(s, now, form.email, "receptionist", began || now);
        const id = register(s, now, { name: form.name, email: form.email, mobile: form.mobile, birthday: form.birthday, marketing: form.marketing, verified });
        return id;
      },
      verified ? "Registered and verified" : "Saved as pending verification",
    );
    if (result.ok) {
      setSaved(result.value);
      setEmail(form.email);
    }
  }

  if (customer) return (
    <Card>
      <CardHeader>
        <CardTitle>{customer.name}</CardTitle>
        <CardDescription>{customer.email}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <Qr value={memberCode(saved)} label="Member QR" className="mx-auto size-48" />
        {!customer.verified && <>
          <Line className="font-medium" label="Email not verified" detail="Needed before using points. The code lasts 10 minutes.">{state.otp?.email === customer.email && <span className="font-normal text-muted-foreground">Preview code {state.otp.code}</span>}</Line>
          <Button size="cta" onClick={() => {
            if (state.otp?.email !== customer.email && !act((s, now) => sendCode(s, now, customer.email, "receptionist")).ok) return;
            setVerifying(true);
          }}>Enter code</Button>
          <TextField label="Wrong email?" value={email} onChange={setEmail} />
          <Button variant="outline" onClick={() => act((s, now) => {
            const target = s.customers.find(c => c.id === saved)!;
            const existing = findByEmail(s, email);
            if (existing && existing.id !== saved) throw new RuleError("This email already has an account.");
            target.email = email.trim().toLowerCase();
            sendCode(s, now, email, "receptionist");
          }, "Verification code sent in preview")}>Fix and resend</Button>
          <VerifyEmail open={verifying} onOpenChange={setVerifying} atCounter />
        </>}
        <div className="flex flex-wrap gap-2 border-t pt-5">
          {onDone ? <Button onClick={() => onDone(saved)}>Continue booking</Button> : <Button onClick={() => swap({ kind: "booking", customerId: saved })}>New booking</Button>}
          {!onDone && <Button variant="outline" onClick={() => swap({ kind: "customer", id: saved })}>Customer card</Button>}
        </div>
      </CardContent>
    </Card>
  );

  const ready = form.name.trim() && form.email.trim() && form.consent;
  return (
    <>
      <div className="grid gap-3">
        <Card>
          <CardContent>
            <form
              onFocus={() => !began && setBegan(Date.now())}
              onSubmit={(e) => {
                e.preventDefault();
                const sent = act((s, now) => {
                  cleanMobile(form.mobile); // Before the code is used up
                  if (findByEmail(s, form.email)) throw new RuleError("This email already has an account.");
                  startRegistration(s, now, form.email, "receptionist", began || now);
                  sendCode(s, now, form.email, "receptionist");
                });
                if (sent.ok) setVerifying(true);
              }}
            >
              <FieldGroup>
                <TextField label="Email" type="email" required autoComplete="off" value={form.email} onChange={(email) => setForm({ ...form, email })} />
                <TextField label="Name" required autoComplete="off" value={form.name} onChange={(name) => setForm({ ...form, name })} />
                <div className="flex flex-col gap-5 sm:flex-row">
                  <TextField label="Birthday (optional)" type="date" max={state.day} value={form.birthday} onChange={(birthday) => setForm({ ...form, birthday })} />
                  <TextField label="Mobile number (optional)" type="tel" autoComplete="off" value={form.mobile} onChange={(mobile) => setForm({ ...form, mobile })} />
                </div>
                <label className="flex cursor-pointer items-start gap-3"><Checkbox checked={form.consent} onCheckedChange={(v) => setForm({ ...form, consent: v })} />The customer agrees that MAD Beauty can keep their details</label>
                <PrivacyNotice className="-mt-3 pl-9" />
                <label className="flex cursor-pointer items-start gap-3"><Checkbox checked={form.marketing} onCheckedChange={(v) => setForm({ ...form, marketing: v })} />Offers by email and Messenger (optional)</label>
                <div className="flex flex-col gap-2">
                  <Button type="submit" size="cta" disabled={!ready}>Send code</Button>
                  <Button type="button" variant="ghost" className="h-12" disabled={!ready} onClick={(e) => e.currentTarget.form!.reportValidity() && save(false)}>Save without a code</Button>
                  <p className="text-center text-sm text-muted-foreground">Without it, they can’t use points yet.</p>
                </div>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between gap-5">
            <div><CardTitle>Or on their phone</CardTitle><CardDescription>Scan to sign up</CardDescription></div>
            <Qr value={`${location.origin}/start?from=counter`} label="Sign-up QR code" className="size-32 shrink-0" />
          </CardContent>
        </Card>
      </div>
      <VerifyEmail open={verifying} onOpenChange={setVerifying} atCounter onDone={() => save(true)} />
    </>
  );
}
