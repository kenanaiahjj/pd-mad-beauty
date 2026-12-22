"use client";

import { useState } from "react";
import { PageTitle } from "@/components/app-shell";
import { DataTable } from "@/components/data-table";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { usePanels } from "@/components/panels";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { act } from "@/lib/demo/act";
import { balance, correctSale, getCustomer, getLounge, noShows, peso, postedPoints, salePoints, visitCount } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { stamp } from "@/lib/demo/time";

export function AdminCustomersScreen() {
  const { state: s } = useDemo();
  const { show } = usePanels();
  const [query, setQuery] = useState("");
  const [receipt, setReceipt] = useState("");
  const [open, setOpen] = useState("");
  const [form, setForm] = useState({ receipt: "", bill: "", note: "" });
  const people = s.customers.filter((c) => `${c.name} ${c.email} ${c.mobile}`.toLowerCase().includes(query.trim().toLowerCase()));
  const sales = s.ledger.filter((e) => e.kind === "earn" && `${e.receipt} ${getCustomer(s, e.customerId).name}`.toLowerCase().includes(receipt.trim().toLowerCase())).sort((a, b) => b.at - a.at);
  const sale = s.ledger.find((e) => e.id === open);
  const bill = Number(form.bill);
  return (
    <>
      <PageTitle title="Customers" accent="and points" />
      <div className="grid gap-3">
        <Card>
          <CardHeader><CardTitle>{s.customers.length} customers</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-4">
            <TextField label="Search" type="search" value={query} onChange={setQuery} className="max-w-sm" />
            <DataTable
              empty="No customer found."
              head={[{ label: "Name" }, { label: "Email" }, { label: "Visits", right: true }, { label: "No-shows", right: true }, { label: "Points", right: true }, { label: "Credit", right: true }, { label: "" }]}
              rows={people.map((c) => ({ key: c.id, cells: [c.name, <span key="e" className="flex flex-wrap items-center gap-2">{c.email}{!c.verified && <Badge variant="warn">Pending verification</Badge>}</span>, visitCount(s, c.id), noShows(s, c.id), balance(s, c.id), peso(c.credit), <Button key="l" variant="outline" aria-label={`Open ${c.name}`} onClick={() => show({ kind: "customer", id: c.id })}>Open</Button>] }))}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Posted sales</CardTitle><CardDescription>Only managers can change a receipt number or amount. The difference is added to the points history.</CardDescription></CardHeader>
          <CardContent className="flex flex-col gap-4">
            <TextField label="Receipt or customer" type="search" value={receipt} onChange={setReceipt} className="max-w-sm" />
            <DataTable
              empty="No sale found."
              head={[{ label: "Receipt" }, { label: "Customer" }, { label: "Lounge" }, { label: "Posted" }, { label: "Bill", right: true }, { label: "Points", right: true }, { label: "" }]}
              rows={sales.slice(0, 20).map((e) => ({ key: e.id, cells: [e.receipt, getCustomer(s, e.customerId).name, getLounge(s, e.loungeId).name, stamp(e.at), peso(e.bill), postedPoints(s, e).toLocaleString("en-PH"), <Button key="b" variant="outline" onClick={() => { setOpen(e.id); setForm({ receipt: e.receipt, bill: String(e.bill), note: "" }); }}>Edit</Button>] }))}
            />
            {sales.length > 20 && <p className="text-muted-foreground">Showing the latest 20 of {sales.length}. Search to find others.</p>}
          </CardContent>
        </Card>
      </div>
      <Dialog open={!!sale} onOpenChange={(v) => !v && setOpen("")}>
        {sale && (
          <DialogContent>
            <DialogHeader><DialogTitle>Edit sale</DialogTitle><DialogDescription>{getCustomer(s, sale.customerId).name}, {peso(sale.bill)}</DialogDescription></DialogHeader>
            <form onSubmit={(e) => { e.preventDefault(); if (act((st, now) => correctSale(st, now, sale.id, form.receipt, bill, form.note), "Sale corrected").ok) setOpen(""); }}>
              <FieldGroup>
                <TextField label="Receipt number" required value={form.receipt} onChange={(v) => setForm({ ...form, receipt: v })} />
                <TextField label="Bill total" required type="number" min="1" step="0.01" value={form.bill} onChange={(v) => setForm({ ...form, bill: v })} hint={bill > 0 ? `Points change by ${salePoints(s, sale, bill) - postedPoints(s, sale)}` : undefined} />
                <TextField label="Reason" required value={form.note} onChange={(v) => setForm({ ...form, note: v })} />
                <Button size="cta" type="submit" disabled={!form.note.trim() || !form.receipt.trim() || !(bill > 0)}>Save</Button>
              </FieldGroup>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
