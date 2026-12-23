"use client";

import { useState } from "react";
import { PageTitle, Toolbar } from "@/components/app-shell";
import { DataTable } from "@/components/data-table";
import { Choices } from "@/components/fluid/choices";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldTitle } from "@/components/ui/field";
import { type AccountInput, cancelInvite, fitsRole, INVITE_DAYS, inviteOver, loungesOf, needsStaff, resendInvite, ROLE_IDS, ROLES, saveAccount, setAccess, withoutAccount } from "@/lib/demo/accounts";
import { act } from "@/lib/demo/act";
import { getLounge, hasLeft } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { matches } from "@/lib/search";
import { stamp } from "@/lib/demo/time";
import type { Account, Role } from "@/lib/demo/types";

type Form = AccountInput & { id: string };
const blank: Form = { id: "", name: "", email: "", role: "reception", loungeIds: [], staffId: "" };

export function TeamScreen() {
  const { state: s, now } = useDemo();
  const [query, setQuery] = useState("");
  const [lounge, setLounge] = useState("");
  const [role, setRole] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const missing = withoutAccount(s);
  const [all, setAll] = useState(false);
  const found = s.accounts.filter((a) => (!role || a.role === role) && (!lounge || loungesOf(s, a).includes(lounge)) && matches(`${a.name} ${a.email}`, query));
  const lounges = (a: Account) => (a.role === "admin" || a.loungeIds.length === s.lounges.length ? "All lounges" : a.loungeIds.map((id) => getLounge(s, id).short).join(", "));
  const edit = (a: Account) => setForm({ id: a.id, name: a.name, email: a.email, role: a.role, loungeIds: a.loungeIds, staffId: a.staffId });
  const status = (a: Account) =>
    a.status === "off" ? <Badge variant="secondary">Access off</Badge> : a.status === "active" ? "Active" : <Badge variant={inviteOver(a, now) ? "bad" : "warn"}>{inviteOver(a, now) ? "Invite expired" : "Invited"}</Badge>;
  return (
    <>
      <PageTitle title="Team" note="Preview only. No emails sent, no limits yet."><Button onClick={() => setForm(blank)}>Invite</Button></PageTitle>
      <div className="grid gap-3">
        {missing.length > 0 && (
          <Card className="gap-3">
            <CardHeader><CardTitle>No account yet {missing.length > 3 && <span className="font-normal text-muted-foreground">{missing.length}</span>}</CardTitle><CardDescription>On the schedule, but can’t see their day</CardDescription></CardHeader>
            <CardContent>
              {missing.slice(0, all ? undefined : 3).map((x) => (
                <div key={x.id} className="row flex flex-wrap items-center gap-x-4 gap-y-2">
                  <p className="grow"><span className="block font-medium">{x.name}</span><span className="block text-sm text-muted-foreground">{x.role}, {getLounge(s, x.loungeId).name}</span></p>
                  <Button variant="outline" aria-label={`Invite ${x.name}`} onClick={() => setForm({ ...blank, name: x.name, role: fitsRole(s, x.id, "clinical") ? "clinical" : "staff", staffId: x.id })}>Invite</Button>
                </div>
              ))}
              {missing.length > 3 && <Button variant="outline" className="mt-3" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${missing.length}`}</Button>}
            </CardContent>
          </Card>
        )}
        <div className="-mb-3 pt-1"><Toolbar>
              <TextField compact label="Search" placeholder="Search" type="search" value={query} onChange={setQuery} />
              <SelectField compact label="Role" value={role} onChange={setRole} options={[{ value: "", label: "All roles" }, ...ROLE_IDS.map((r) => ({ value: r, label: ROLES[r].label }))]} />
              <SelectField compact label="Lounge" value={lounge} onChange={setLounge} options={[{ value: "", label: "All lounges" }, ...s.lounges.map((l) => ({ value: l.id, label: l.name }))]} />
        </Toolbar></div>
        <Card>
          <CardContent>
            <DataTable
              stack="wide"
              page={20}
              empty="No one matches these filters."
              head={[{ label: "Name" }, { label: "Role" }, { label: "Lounges" }, { label: "Last used" }, { label: "Status" }, { label: "" }]}
              rows={found.map((a) => ({ key: a.id, open: () => edit(a), sort: [a.name, ROLES[a.role].label, lounges(a), a.seen ?? 0], cells: [<span key="n" className="block min-w-0"><span className="block">{a.name}</span><span className="block text-sm font-normal break-all text-muted-foreground">{a.email}</span></span>, ROLES[a.role].label, lounges(a), a.seen ? stamp(a.seen) : "Never", status(a), <Button key="b" variant="ghost" aria-label={`Edit ${a.name}`} onClick={() => edit(a)}>Edit</Button>] }))}
            />
          </CardContent>
        </Card>
      </div>
      <Dialog disablePointerDismissal open={!!form} onOpenChange={(open) => !open && setForm(null)}>
        {form && <DialogContent className="max-h-[90dvh] overflow-y-auto"><Editor key={form.id} form={form} onChange={setForm} onClose={() => setForm(null)} /></DialogContent>}
      </Dialog>
    </>
  );
}

function Editor({ form, onChange, onClose }: { form: Form; onChange: (form: Form) => void; onClose: () => void }) {
  const { state: s } = useDemo();
  const [turningOff, setTurningOff] = useState(false);
  const account = s.accounts.find((a) => a.id === form.id);
  const people = s.staff.filter((x) => (!hasLeft(x, s.day) || x.id === form.staffId) && fitsRole(s, x.id, form.role) && !s.accounts.some((a) => a.id !== form.id && a.staffId === x.id));
  const ready = form.name.trim() && form.email.trim() && (form.role === "admin" || (needsStaff(form.role) ? form.staffId : form.loungeIds.length));
  if (account && turningOff) {
    return (
      <>
        <DialogHeader><DialogTitle>Turn off access for {account.name}?</DialogTitle><DialogDescription>They can’t open the staff app until you turn it back on.{account.staffId && " Their bookings and schedule stay."}</DialogDescription></DialogHeader>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={() => setTurningOff(false)}>Back</Button>
          <Button variant="destructive" onClick={() => { if (act((st, now) => setAccess(st, now, account.id, false, st.using.group), `Access is off for ${account.name}`, (st, now) => setAccess(st, now, account.id, true, st.using.group)).ok) onClose(); }}>Turn off access</Button>
        </div>
      </>
    );
  }
  return (
    <>
      <DialogHeader><DialogTitle>{account ? account.name : "Invite someone"}</DialogTitle><DialogDescription>{account ? "Applies the next time they open the app" : `The invite lasts ${INVITE_DAYS} days`}</DialogDescription></DialogHeader>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (act((st, now) => saveAccount(st, now, form.id, form), account ? "Saved" : `${form.name.trim()} is invited`).ok) onClose();
        }}
      >
        <FieldGroup>
          <TextField label="Name" required autoComplete="off" value={form.name} onChange={(name) => onChange({ ...form, name })} />
          <TextField label="Email" type="email" required autoComplete="off" value={form.email} onChange={(email) => onChange({ ...form, email })} />
          <div className="flex flex-col gap-2">
            <SelectField label="Role" value={form.role} onChange={(role) => onChange({ ...form, role: role as Role, staffId: form.staffId && fitsRole(s, form.staffId, role as Role) ? form.staffId : "" })} options={ROLE_IDS.map((r) => ({ value: r, label: ROLES[r].label }))} />
            <p className="px-1 text-sm text-muted-foreground">{ROLES[form.role].summary}</p>
          </div>
          {needsStaff(form.role) ? (
            people.length ? (
              <SelectField label="Who on the schedule" value={form.staffId} onChange={(staffId) => onChange({ ...form, staffId })} options={[{ value: "", label: "Choose" }, ...people.map((x) => ({ value: x.id, label: `${x.name}, ${getLounge(s, x.loungeId).short}` }))]} />
            ) : (
              <p className="rounded-2xl bg-warn px-4 py-3 text-warn-foreground">Everyone with this job has an account. Add new people in Staff schedules first.</p>
            )
          ) : (
            form.role !== "admin" && <Field><FieldTitle>Lounges they can see</FieldTitle><Choices multiple label="Lounges they can see" value={form.loungeIds} onChange={(loungeIds) => onChange({ ...form, loungeIds })} options={s.lounges.map((l) => ({ value: l.id, label: l.name }))} /></Field>
          )}
          <Button size="cta" type="submit" disabled={!ready}>{account ? "Save" : "Invite"}</Button>
          {account && (
            <div className="flex flex-wrap justify-center gap-2">
              {account.status === "invited" && <Button type="button" variant="outline" onClick={() => { if (act((st, now) => resendInvite(st, now, account.id), `New invite for ${account.name}`).ok) onClose(); }}>Send a new invite</Button>}
              {account.status === "off" ? (
                <Button type="button" variant="outline" onClick={() => { if (act((st, now) => setAccess(st, now, account.id, true, st.using.group), `Access is on for ${account.name}`).ok) onClose(); }}>Turn on access</Button>
              ) : !account.seen ? (
                <Button type="button" variant="destructive" onClick={() => { if (act((st) => cancelInvite(st, account.id), `Invite for ${account.name} cancelled`, (st) => void st.accounts.push(account)).ok) onClose(); }}>Cancel the invite</Button>
              ) : account.id !== s.using.group && <Button type="button" variant="destructive" onClick={() => setTurningOff(true)}>Turn off access</Button>}
            </div>
          )}
        </FieldGroup>
      </form>
    </>
  );
}
