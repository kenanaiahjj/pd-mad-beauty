"use client";

import { useState } from "react";
import { Nothing, PageTitle, Toolbar } from "@/components/app-shell";
import { DataTable } from "@/components/data-table";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ProductImage } from "@/components/product-image";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Switch } from "@/components/fluid/switch";
import { act } from "@/lib/demo/act";
import { ABOUT_MAX, canDrip, featureService, isOffered, kindName, menuOf, onMenu, removeService, restoreService, saveService, saveServiceOrder, type ServiceInput } from "@/lib/demo/catalog";
import { getLounge, hasLeft, isUpcoming, peso, serviceImage } from "@/lib/demo/rules";
import { matches } from "@/lib/search";
import { useDemo } from "@/lib/demo/store";
import type { Service, State } from "@/lib/demo/types";
import { OrderDialog } from "./order-dialog";
import { PictureField } from "./picture-field";
import { picturesFor } from "./pictures";
import { ServiceTypes } from "./service-types";

const RULE: Record<Service["feeRule"], string> = { auto: "By rules", always: "Always", never: "Never" };
/** With more services than this, the page gets a search, and each lounge shows PAGE at a time. */
const MANY = 24;
const PAGE = 10;

/** Starts on something the lounge already does. */
const blank = (s: State, loungeId: string): ServiceInput & { id: string } => {
  const does = s.staff.filter((x) => x.loungeId === loungeId && !hasLeft(x, s.day)).flatMap((x) => x.kinds);
  return { id: "", loungeId, name: "", kind: s.kinds.find((k) => k.id !== "drip" && does.includes(k.id))?.id ?? s.kinds[0].id, minutes: 60, buffer: 5, price: 0, feeRule: "auto", active: true };
};

export function ServicesScreen() {
  const { state: s } = useDemo();
  const [edit, setEdit] = useState<(ServiceInput & { id: string }) | null>(null);
  /** Shown on the lounge's booking banner. */
  const [banner, setBanner] = useState(false);
  const openEdit = (x: (ServiceInput & { id: string }) | null) => { setEdit(x); setBanner(!!x?.id && getLounge(s, x.loungeId).featured === x.id); };
  const [ordering, setOrdering] = useState("");
  const [removing, setRemoving] = useState<Service | null>(null);
  const booked = (id: string) => s.bookings.filter((b) => isUpcoming(b) && b.day >= s.day && b.lines.some((l) => l.serviceId === id)).length;
  const nobody = !!edit?.active && !s.staff.some((x) => x.loungeId === edit.loungeId && x.kinds.includes(edit.kind) && !hasLeft(x, s.day));
  const replaced = edit && s.services.find((x) => x.id === getLounge(s, edit.loungeId).featured && x.id !== edit.id && !x.removed);
  const [query, setQuery] = useState("");
  const [lounge, setLounge] = useState("");
  const groups = s.lounges
    .filter((l) => !lounge || l.id === lounge)
    .map((l) => ({ l, menu: menuOf(s, l.id).filter((x) => matches(`${x.name} ${kindName(s, x.kind)}`, query)) }))
    .filter((g) => !query.trim() || g.menu.length);
  return (
    <>
      <PageTitle title="Services" />
      {onMenu(s).length > MANY && (
        <Toolbar>
          <TextField compact label="Search services" placeholder="Search" type="search" autoComplete="off" value={query} onChange={setQuery} />
          <SelectField compact label="Lounge" value={lounge} onChange={setLounge} options={[{ value: "", label: "All lounges" }, ...s.lounges.map((l) => ({ value: l.id, label: l.name }))]} />
        </Toolbar>
      )}
      <div className="grid gap-3">
        {groups.map(({ l, menu }) => (
          <Card key={l.id} className="gap-3">
            <CardHeader className="flex items-center justify-between"><CardTitle>{l.name}</CardTitle><span className="flex gap-1">{onMenu(s, l.id).length > 1 && <Button variant="ghost" aria-label={`Change the order at ${l.name}`} onClick={() => setOrdering(l.id)}>Order</Button>}<Button variant="outline" aria-label={`Add a service at ${l.name}`} onClick={() => openEdit(blank(s, l.id))}>Add</Button></span></CardHeader>
            <CardContent>
              <DataTable stack="middle"
                page={PAGE}
                empty="No services yet. Customers see this lounge once it has one."
                head={[{ label: "Service", width: "w-[32%]" }, { label: "Type", width: "w-[10%]", wideOnly: true }, { label: "Minutes", right: true, width: "w-[10%]" }, { label: "Buffer", right: true, width: "w-[9%]", wideOnly: true }, { label: "From", right: true, width: "w-[11%]" }, { label: "Fee", width: "w-[10%]", usual: "By rules" }, { label: "Status", width: "w-[10%]", usual: "Offered" }, { label: "" }]}
                rows={menu.map((x) => ({ key: x.id, open: () => openEdit(x), sort: [x.name, kindName(s, x.kind), x.minutes, x.buffer, x.price], cells: [<span key="n" className="flex items-center gap-3"><ProductImage name={serviceImage(x)} sizes="40px" className="size-10 shrink-0 rounded-md" /><span>{x.name}{l.featured === x.id && <span className="block text-sm text-muted-foreground">On the banner</span>}</span></span>, kindName(s, x.kind), x.minutes, x.buffer, peso(x.price), RULE[x.feeRule], !x.active ? <Badge key="a" variant="secondary">Hidden</Badge> : isOffered(s, x) ? "Offered" : <Badge key="a" variant="warn">No staff</Badge>, <Button key="b" variant="ghost" aria-label={`Edit ${x.name}`} onClick={() => openEdit(x)}>Edit</Button>] }))}
              />
            </CardContent>
          </Card>
        ))}
        {!groups.length && <Nothing>No services match.</Nothing>}
        {!query.trim() && <ServiceTypes />}
      </div>
      <Dialog disablePointerDismissal open={!!edit} onOpenChange={(v) => !v && setEdit(null)}>
        {edit && (
          <DialogContent className="max-h-[90dvh] overflow-y-auto">
            <DialogHeader><DialogTitle>{edit.id ? "Edit service" : "New service"}</DialogTitle><DialogDescription>{getLounge(s, edit.loungeId).name}</DialogDescription></DialogHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const { id, ...input } = edit;
                if (act((st) => featureService(st, saveService(st, id, input), banner && input.active), id ? "Saved" : `${input.name.trim()} added`).ok) openEdit(null);
              }}
            >
              <FieldGroup>
                <TextField label="Name" required value={edit.name} onChange={(name) => setEdit({ ...edit, name })} hint={edit.kind === "drip" ? "Drip wording needs the doctor’s sign-off. No whitening claims." : undefined} />
                <TextField label="Description (optional)" maxLength={ABOUT_MAX} value={edit.about ?? ""} onChange={(about) => setEdit({ ...edit, about })} hint={edit.about ? `${ABOUT_MAX - edit.about.length} characters left` : undefined} />
                {(edit.about || edit.aboutFil) && <TextField label="In Filipino" required={!!edit.about?.trim()} maxLength={ABOUT_MAX} value={edit.aboutFil ?? ""} onChange={(aboutFil) => setEdit({ ...edit, aboutFil })} />}
                <div className="flex gap-3">
                  <SelectField label="Type" value={edit.kind} onChange={(kind) => setEdit({ ...edit, kind, feeRule: kind === "drip" && edit.feeRule === "never" ? "auto" : edit.feeRule, image: edit.image?.includes(":") ? edit.image : undefined })} options={s.kinds.filter((k) => k.id !== "drip" || edit.kind === "drip" || canDrip(s, edit.loungeId)).map((k) => ({ value: k.id, label: k.name }))} />
                  <TextField label="From price" type="number" min="1" required value={edit.price || ""} onChange={(v) => setEdit({ ...edit, price: Number(v) })} />
                </div>
                <PictureField key={edit.kind} value={serviceImage(edit)} options={picturesFor(edit.kind)} onChange={(image) => setEdit({ ...edit, image })} />
                <div className="flex gap-3">
                  <TextField label="Minutes" type="number" min="5" step="5" required value={edit.minutes || ""} onChange={(v) => setEdit({ ...edit, minutes: Number(v) })} />
                  <TextField label="Buffer after" type="number" min="5" max="10" required value={edit.buffer || ""} onChange={(v) => setEdit({ ...edit, buffer: Number(v) })} />
                </div>
                <SelectField label="Reservation fee" value={edit.feeRule} onChange={(v) => setEdit({ ...edit, feeRule: v as Service["feeRule"] })} options={Object.entries(RULE).filter(([k]) => edit.kind !== "drip" || k !== "never").map(([value, label]) => ({ value, label }))} />
                <Switch className="flex-row-reverse justify-between px-0" label="Offered to customers" checked={edit.active} onToggle={() => setEdit({ ...edit, active: !edit.active })} />
                {edit.active && <Switch className="flex-row-reverse justify-between px-0" label="On the booking banner" checked={banner} onToggle={() => setBanner(!banner)} />}
                {edit.active && banner && replaced && <p className="-mt-3 text-sm text-muted-foreground">Replaces {replaced.name}</p>}
                {nobody && <p role="status" className="rounded-2xl bg-warn px-4 py-3 text-warn-foreground">Nobody at {getLounge(s, edit.loungeId).name} does {kindName(s, edit.kind).toLowerCase()} yet, so customers won’t see this. Add it to someone in Staff schedules.</p>}
                <Button size="cta" type="submit" disabled={!edit.name.trim()}>Save</Button>
                {edit.id && <Button type="button" variant="destructive" className="self-center" onClick={() => setRemoving(s.services.find((x) => x.id === edit.id)!)}>Remove service</Button>}
              </FieldGroup>
            </form>
          </DialogContent>
        )}
      </Dialog>
      {ordering && (
        <OrderDialog
          title="Order of services"
          note={`${getLounge(s, ordering).name}, as customers see it`}
          groups={s.kinds.map((k) => ({ label: k.name, items: menuOf(s, ordering).filter((x) => x.kind === k.id) })).filter((g) => g.items.length)}
          onClose={() => setOrdering("")}
          onSave={(ids) => act((st) => saveServiceOrder(st, ordering, ids), "Order saved").ok}
        />
      )}
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(v) => !v && setRemoving(null)}
        title={`Remove ${removing?.name}?`}
        note={removing && booked(removing.id) ? `${booked(removing.id)} booked ${booked(removing.id) === 1 ? "visit" : "visits"} will still happen. Nobody can book it again.` : "Nobody can book it again. Past visits keep it."}
        action="Remove service"
        onConfirm={() => { const x = removing!; if (act((st, now) => removeService(st, now, x.id), `${x.name} removed`, (st) => restoreService(st, x.id, x.active)).ok) setEdit(null); }}
      />
    </>
  );
}
