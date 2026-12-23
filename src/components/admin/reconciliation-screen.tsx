"use client";

import { useState } from "react";
import { PageTitle, Toolbar } from "@/components/app-shell";
import { Line } from "@/components/customer/screen";
import { csvHref, DataTable } from "@/components/data-table";
import { amount, count, Figure, Figures } from "@/components/overview";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Choices } from "@/components/fluid/choices";
import { act } from "@/lib/demo/act";
import { addPosDiscount, getCustomer, getLounge, peso, reissueVoucher, removePosDiscount, resolveMismatch } from "@/lib/demo/rules";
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
  const left = all.filter((r) => r.problem && !r.resolved).length;
  const picked = all.find((r) => r.key === open);
  const voucher = s.vouchers.find((v) => v.code === picked?.code);
  /** What was copied from the POS report, which may be the part that is wrong. */
  const typed = s.posDiscounts.find((p) => p.day === day && p.receipt === picked?.receipt && p.loungeId === picked.loungeId);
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
      <PageTitle title="Reconciliation">
        <Figures>
          <Figure label="To follow up">{left}</Figure>
          <Figure label="Redeemed">{peso(groups[0].value)}</Figure>
        </Figures>
      </PageTitle>
      <Toolbar>
        <TextField compact label="Day" type="date" max={s.day} value={day} onChange={(v) => v && setDay(v)} />
        <SelectField compact label="Lounge" value={lounge} onChange={setLounge} options={[{ value: "", label: "All lounges" }, ...s.lounges.map((l) => ({ value: l.id, label: l.name }))]} />
        <div className="col-span-2 flex grow flex-wrap justify-between gap-2">
        <Choices view label="Show" value={show} onChange={setShow} options={[{ value: "all", label: "All" }, { value: "open", label: "To follow up" }]} />
        <a className={buttonVariants({ variant: "outline", className: "h-11" })} download={`redemptions-${day}.csv`} href={csv}>Export</a>
        </div>
      </Toolbar>
      <div className="grid gap-3">
        <Card>
          <CardContent>
            <DataTable
              stack="full"
              empty={show === "open" ? "Nothing to follow up" : "No points used on this day"}
              head={[{ label: "Voucher" }, { label: "Lounge" }, { label: "Value", right: true }, { label: "Receipt" }, { label: "Validated by" }, { label: "Status" }, { label: "" }]}
              rows={rows.map((r) => ({
                key: r.key,
                cells: [
                  <span key="v" className="block">{r.customerId ? getCustomer(s, r.customerId).name : "Unknown customer"}<span className="block text-sm font-normal text-muted-foreground">{r.kind === "Manual" ? `Manual ${r.code}` : r.code || r.kind}</span></span>, getLounge(s, r.loungeId).name, peso(r.value), r.receipt || "None", r.validator,
                  r.problem && !r.resolved ? <Badge key="s" variant={r.problem === "Waiting for approval" ? "warn" : "bad"}>{r.problem}</Badge> : r.problem ? "Resolved" : "Matched",
                  r.problem && <Button key="b" variant={r.resolved ? "ghost" : "outline"} onClick={() => { setOpen(r.key); setNote(r.resolved); }}>{r.resolved ? "See note" : "Follow up"}</Button>,
                ],
              }))}
            />
          </CardContent>
        </Card>
        <div className="@container"><div className="grid items-start gap-3 @2xl:grid-cols-2">
        <Card className="gap-3">
          <CardHeader><CardTitle>Redemptions</CardTitle></CardHeader>
          <CardContent>
            <DataTable head={[{ label: "Status" }, { label: "Count", right: true }, { label: "Value", right: true }]}
              rows={groups.map((r) => ({ key: r.name, cells: [r.name, count(r.count), amount(r.value)] }))} />
          </CardContent>
        </Card>
        <Card className="gap-3">
          <CardHeader><CardTitle>Fees</CardTitle><CardDescription>Without store credit</CardDescription></CardHeader>
          <CardContent>
            <DataTable head={[{ label: "Type" }, { label: "Count", right: true }, { label: "Value", right: true }]}
              rows={fees.map((r) => ({ key: r.name, cells: [r.name, count(r.count), amount(r.value)] }))} />
            <Line className="border-t pt-4" label="Points credited" detail={`${visits} ${visits === 1 ? "sale" : "sales"}`}>{credited.toLocaleString("en-PH")}</Line>
          </CardContent>
        </Card>
        </div></div>
        {actors.length > 0 && <Card className="gap-3">
          <CardHeader><CardTitle>By validator</CardTitle></CardHeader>
          <CardContent>
            <DataTable head={[{ label: "Validated by" }, { label: "Count", right: true }, { label: "Points", right: true }, { label: "Value", right: true }]}
              rows={actors.map((r) => ({ key: r.actor, cells: [r.name, r.count, r.points, peso(r.value)] }))} />
          </CardContent>
        </Card>}
        <Card>
          <CardHeader><CardTitle>Add a POS discount</CardTitle><CardDescription>One entry per discount line on the day’s POS report</CardDescription></CardHeader>
          <CardContent>
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                const done = act((st) => addPosDiscount(st, { loungeId: line.loungeId, receipt: line.receipt, value: Number(line.value), day }), "Added");
                if (done.ok) setLine({ ...line, receipt: "", value: "" });
              }}
            >
              <SelectField label="Lounge" className="w-44" value={line.loungeId} onChange={(loungeId) => setLine({ ...line, loungeId })} options={s.lounges.map((l) => ({ value: l.id, label: l.name }))} />
              <TextField label="Receipt number" required className="w-44" value={line.receipt} onChange={(receipt) => setLine({ ...line, receipt })} />
              <TextField label="Discount" required type="number" min="1" className="w-32" value={line.value} onChange={(value) => setLine({ ...line, value })} />
              <Button type="submit" variant="outline" className="h-13 px-6" disabled={!line.receipt.trim() || !(Number(line.value) > 0)}>Add</Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <Dialog disablePointerDismissal open={!!picked} onOpenChange={(v) => !v && setOpen("")}>
        {picked && (
          <DialogContent>
            <DialogHeader><DialogTitle>{picked.problem}</DialogTitle><DialogDescription>{picked.code || `Receipt ${picked.receipt}`}, {peso(picked.value)}, {getLounge(s, picked.loungeId).name}</DialogDescription></DialogHeader>
            <TextField label="What happened" value={note} onChange={setNote} />
            <div className="flex flex-wrap gap-2">
              <Button disabled={!note.trim()} onClick={() => { act((st) => resolveMismatch(st, picked.key, note), "Resolved", (st) => resolveMismatch(st, picked.key, "")); setOpen(""); }}>Mark resolved</Button>
              {voucher?.status === "locked" && voucher.scenario === "b" && <Button variant="outline" onClick={() => { act((st, now) => reissueVoucher(st, now, voucher.code), (code) => `New voucher ${code} is in the customer’s wallet`); setOpen(""); }}>Never used, reissue it</Button>}
              {typed && <Button variant="destructive" onClick={() => { if (act((st) => removePosDiscount(st, typed.id), "POS discount removed", (st) => void st.posDiscounts.push(typed)).ok) setOpen(""); }}>Remove the POS entry</Button>}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
