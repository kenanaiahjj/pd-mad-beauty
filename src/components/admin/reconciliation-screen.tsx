"use client";

import { useState } from "react";
import { PageTitle } from "@/components/app-shell";
import { csvHref, DataTable } from "@/components/data-table";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Choices } from "@/components/fluid/choices";
import { act } from "@/lib/demo/act";
import { getCustomer, getLounge, peso, reissueVoucher, RuleError } from "@/lib/demo/rules";
import { daySummary } from "@/lib/demo/reports";
import { useDemo } from "@/lib/demo/store";

export function ReconciliationScreen() {
  const { state: s } = useDemo();
  const [day, setDay] = useState(s.day);
  const [lounge, setLounge] = useState("");
  const [show, setShow] = useState("all");
  const [open, setOpen] = useState("");
  const [note, setNote] = useState("");
  const [line, setLine] = useState({ loungeId: s.lounges[0].id, receipt: "", value: "" });
  const { all, groups, fees, actors, credited, visits } = daySummary(s, day, lounge);
  const rows = all.filter((r) => show === "all" || (r.problem && !r.resolved));
  const picked = all.find((r) => r.key === open);
  const voucher = s.vouchers.find((v) => v.code === picked?.code);
  const csv = csvHref([
    ["Type", "Voucher", "Lounge", "Customer", "Points", "Value", "Receipt", "Validator ID", "Validated by", "Problem", "Resolution"],
    ...all.map((r) => [r.kind, r.code, getLounge(s, r.loungeId).name, r.customerId ? getCustomer(s, r.customerId).name : "", r.points, r.value, r.receipt, r.actor, r.validator, r.problem, r.resolved]),
    [], ["Summary", "Count", "Points", "Value"],
    ...groups.map((r) => [r.name, r.count, r.points, r.value]),
    ["Points credited", visits, credited, ""],
    ...fees.map((r) => [r.name, r.count, "", r.value]),
    [], ["Validator ID", "Name", "Redemptions", "Points", "Value"],
    ...actors.map((r) => [r.actor, r.name, r.count, r.points, r.value]),
  ]);

  return (
    <>
      <PageTitle title="Points used" accent="and receipts">
        <a className={buttonVariants({ variant: "outline" })} download={`redemptions-${day}.csv`} href={csv}>Export day</a>
      </PageTitle>
      <div className="grid gap-3">
        <Card>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-wrap items-end gap-3">
              <TextField label="Day" type="date" max={s.day} value={day} onChange={(v) => v && setDay(v)} className="w-48" />
              <SelectField label="Lounge" className="w-48" value={lounge} onChange={setLounge} options={[{ value: "", label: "All lounges" }, ...s.lounges.map((l) => ({ value: l.id, label: l.name }))]} />
              <Choices label="Show" value={show} onChange={setShow} options={[{ value: "all", label: "All" }, { value: "open", label: "To follow up" }]} />
            </div>
            <DataTable head={[{ label: "Redemptions" }, { label: "Count", right: true }, { label: "Value", right: true }]}
              rows={groups.map((r) => ({ key: r.name, cells: [r.name, r.count, peso(r.value)] }))} />
            <p className="font-medium">{all.filter((r) => r.problem && !r.resolved).length} to follow up, including pending and POS-only entries.</p>
            <DataTable
              empty={show === "open" ? "No follow-ups left." : "No points were used on this day."}
              head={[{ label: "Voucher" }, { label: "Lounge" }, { label: "Customer" }, { label: "Value", right: true }, { label: "Receipt" }, { label: "Validated by" }, { label: "Status" }, { label: "" }]}
              rows={rows.map((r) => ({
                key: r.key,
                cells: [
                  r.kind === "Manual" ? `Manual ${r.code}` : r.code || r.kind, getLounge(s, r.loungeId).name, r.customerId ? getCustomer(s, r.customerId).name : "Unknown", peso(r.value), r.receipt || "None", r.validator,
                  <Badge key="s" variant={!r.problem ? "ok" : r.resolved ? "secondary" : "bad"}>{!r.problem ? "Matched" : r.resolved ? "Resolved" : r.problem}</Badge>,
                  r.problem && <Button key="b" variant="outline" onClick={() => { setOpen(r.key); setNote(r.resolved); }}>{r.resolved ? "See note" : "Follow up"}</Button>,
                ],
              }))}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>App redemptions by validator</CardTitle></CardHeader>
          <CardContent>
            <DataTable head={[{ label: "Validated by" }, { label: "Count", right: true }, { label: "Points", right: true }, { label: "Value", right: true }]}
              rows={actors.map((r) => ({ key: r.actor, cells: [r.name, r.count, r.points, peso(r.value)] }))} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Points and fees</CardTitle><CardDescription>{credited} points credited across {visits} visits. Collections and refunds exclude store credit.</CardDescription></CardHeader>
          <CardContent>
            <DataTable head={[{ label: "Fees" }, { label: "Count", right: true }, { label: "Value", right: true }]}
              rows={fees.map((r) => ({ key: r.name, cells: [r.name, r.count, peso(r.value)] }))} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Add a discount from the POS report</CardTitle><CardDescription>The POS isn’t connected, so type in each discount line at the end of the day.</CardDescription></CardHeader>
          <CardContent>
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                const receipt = line.receipt.trim().toUpperCase();
                const done = act((st) => {
                  if (st.posDiscounts.some((p) => p.loungeId === line.loungeId && p.receipt === receipt && p.day === day)) throw new RuleError("That receipt is already listed.");
                  st.posDiscounts.push({ id: `D-${st.nextId++}`, loungeId: line.loungeId, receipt, value: Number(line.value), day });
                }, "Added");
                if (done.ok) setLine({ ...line, receipt: "", value: "" });
              }}
            >
              <SelectField label="Lounge" className="w-44" value={line.loungeId} onChange={(loungeId) => setLine({ ...line, loungeId })} options={s.lounges.map((l) => ({ value: l.id, label: l.name }))} />
              <TextField label="Receipt number" required className="w-44" value={line.receipt} onChange={(receipt) => setLine({ ...line, receipt })} />
              <TextField label="Discount" required type="number" min="1" className="w-32" value={line.value} onChange={(value) => setLine({ ...line, value })} />
              <Button type="submit" variant="outline" className="h-12" disabled={!line.receipt.trim() || !(Number(line.value) > 0)}>Add</Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <Dialog open={!!picked} onOpenChange={(v) => !v && setOpen("")}>
        {picked && (
          <DialogContent>
            <DialogHeader><DialogTitle>{picked.problem}</DialogTitle><DialogDescription>{picked.code || `Receipt ${picked.receipt}`}, {peso(picked.value)}, {getLounge(s, picked.loungeId).name}</DialogDescription></DialogHeader>
            <TextField label="What happened" value={note} onChange={setNote} />
            <div className="flex flex-wrap gap-2">
              <Button disabled={!note.trim()} onClick={() => { act((st) => void (st.resolved[picked.key] = note.trim()), "Resolved"); setOpen(""); }}>Mark resolved</Button>
              {voucher?.status === "locked" && voucher.scenario === "b" && <Button variant="outline" onClick={() => { act((st, now) => reissueVoucher(st, now, voucher.code), (code) => `New voucher ${code} is in the customer’s wallet`); setOpen(""); }}>Never used, reissue it</Button>}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
