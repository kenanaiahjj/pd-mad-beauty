"use client";

import { useState } from "react";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { act } from "@/lib/demo/act";
import { kindInUse, onMenu, removeKind, saveKind, saveKindOrder } from "@/lib/demo/catalog";
import { useDemo } from "@/lib/demo/store";
import type { ServiceKind } from "@/lib/demo/types";
import { OrderDialog } from "./order-dialog";

/** The groups customers browse by, each with a tip shown once they've booked. */
export function ServiceTypes() {
  const { state: s } = useDemo();
  const [edit, setEdit] = useState<ServiceKind | null>(null);
  const [ordering, setOrdering] = useState(false);
  const why = edit?.id ? kindInUse(s, edit.id) : "";
  return (
    <Card className="gap-3">
      <CardHeader className="flex items-center justify-between gap-3">
        <div><CardTitle>Types</CardTitle><CardDescription>How customers browse, and what to do before a visit</CardDescription></div>
        <span className="flex shrink-0 gap-1">
          {s.kinds.length > 1 && <Button variant="ghost" aria-label="Change the order of types" onClick={() => setOrdering(true)}>Order</Button>}
          <Button variant="outline" aria-label="Add a type" onClick={() => setEdit({ id: "", name: "", fil: "", tip: "", tipFil: "" })}>Add</Button>
        </span>
      </CardHeader>
      <CardContent className="flex flex-col">
        {s.kinds.map((k) => {
          const count = onMenu(s).filter((x) => x.kind === k.id).length;
          return (
            <div key={k.id} className="row flex items-center gap-3">
              <span className="min-w-0 grow">
                <span className="block font-medium">{k.name} <span className="font-normal text-muted-foreground tabular-nums">{count}</span></span>
                <span className="block text-sm text-muted-foreground">{k.tip || "No tip"}</span>
              </span>
              <Button variant="ghost" aria-label={`Edit ${k.name}`} onClick={() => setEdit(k)}>Edit</Button>
            </div>
          );
        })}
      </CardContent>
      {ordering && <OrderDialog title="Order of types" note="As customers see them, at every lounge" groups={[{ items: s.kinds }]} onClose={() => setOrdering(false)} onSave={(ids) => act((st) => saveKindOrder(st, ids), "Order saved").ok} />}
      <Dialog disablePointerDismissal open={!!edit} onOpenChange={(v) => !v && setEdit(null)}>
        {edit && (
          <DialogContent className="max-h-[90dvh] overflow-y-auto">
            <DialogHeader><DialogTitle>{edit.id ? "Edit type" : "New type"}</DialogTitle><DialogDescription>Customers see these words</DialogDescription></DialogHeader>
            <form onSubmit={(e) => { e.preventDefault(); if (act((st) => saveKind(st, edit), "Saved").ok) setEdit(null); }}>
              <FieldGroup>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-3">
                  <TextField label="Name" required placeholder="Facials" value={edit.name} onChange={(name) => setEdit({ ...edit, name })} />
                  <TextField label="In Filipino" required value={edit.fil} onChange={(fil) => setEdit({ ...edit, fil })} />
                </div>
                <TextField label="Before the visit (optional)" placeholder="Come with no makeup." value={edit.tip} onChange={(tip) => setEdit({ ...edit, tip })} />
                <TextField label="In Filipino" required={!!edit.tip.trim()} value={edit.tipFil} onChange={(tipFil) => setEdit({ ...edit, tipFil })} />
                <Button size="cta" type="submit" disabled={!edit.name.trim() || !edit.fil.trim()}>Save</Button>
                {edit.id && (why
                  ? <p className="text-center text-sm text-muted-foreground">{why}</p>
                  : <Button type="button" variant="destructive" className="self-center" onClick={() => { if (act((st) => removeKind(st, edit.id), `${edit.name} removed`).ok) setEdit(null); }}>Remove type</Button>)}
              </FieldGroup>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </Card>
  );
}
