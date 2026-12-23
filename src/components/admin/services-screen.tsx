"use client";

import { useState } from "react";
import { Nothing, PageTitle, Toolbar } from "@/components/app-shell";
import { DataTable } from "@/components/data-table";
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
import { getLounge, peso, serviceImage } from "@/lib/demo/rules";
import { matches } from "@/lib/search";
import { useDemo } from "@/lib/demo/store";
import type { Kind, ProductImageName, Service } from "@/lib/demo/types";

export const KIND: Record<Kind, string> = { lashes: "Lashes", nails: "Nails", brows: "Brows", drip: "Drips" };
const RULE: Record<Service["feeRule"], string> = { auto: "By rules", always: "Always", never: "Never" };
/** Pictures that suit each kind. The first is the one a service gets when nobody chooses. */
const PICTURES: Record<Kind, Partial<Record<ProductImageName, string>>> = {
  lashes: { lashes: "Natural lashes", wispy: "Wispy lashes", wand: "Lash wand", tweezers: "Tweezers", dropper: "Dropper bottle" },
  nails: { polish: "Nail polish", tips: "Nail tips", trio: "Three polishes", pedi: "Polish and file", dropper: "Dropper bottle" },
  brows: { brow: "Brow pencil", pot: "Tint pot", wand: "Brow wand", tweezers: "Tweezers" },
  drip: { vial: "Vial", citrus: "Vial with orange", ampoules: "Ampoules" },
};

/** With more services than this, the page gets a search, and each lounge shows PAGE at a time. */
const MANY = 24;
const PAGE = 10;

export function ServicesScreen() {
  const { state: s } = useDemo();
  const [edit, setEdit] = useState<Service | null>(null);
  const [query, setQuery] = useState("");
  const [lounge, setLounge] = useState("");
  const groups = s.lounges
    .filter((l) => !lounge || l.id === lounge)
    .map((l) => ({ l, menu: s.services.filter((x) => x.loungeId === l.id && matches(`${x.name} ${KIND[x.kind]}`, query)) }))
    .filter((g) => !query.trim() || g.menu.length);
  return (
    <>
      <PageTitle title="Services" />
      {s.services.length > MANY && (
        <Toolbar>
          <TextField compact label="Search services" placeholder="Search" type="search" autoComplete="off" value={query} onChange={setQuery} />
          <SelectField compact label="Lounge" value={lounge} onChange={setLounge} options={[{ value: "", label: "All lounges" }, ...s.lounges.map((l) => ({ value: l.id, label: l.name }))]} />
        </Toolbar>
      )}
      <div className="grid gap-3">
        {groups.map(({ l, menu }) => (
          <Card key={l.id} className="gap-3">
            <CardHeader className="flex items-center justify-between"><CardTitle>{l.name}</CardTitle><Button variant="outline" aria-label={`Add a service at ${l.name}`} onClick={() => setEdit({ id: "", loungeId: l.id, name: "", kind: "nails", minutes: 60, buffer: 5, price: 500, feeRule: "auto", active: true })}>Add</Button></CardHeader>
            <CardContent>
              <DataTable stack="middle"
                page={PAGE}
                empty="No services yet."
                head={[{ label: "Service", width: "w-[32%]" }, { label: "Type", width: "w-[10%]", wideOnly: true }, { label: "Minutes", right: true, width: "w-[10%]" }, { label: "Buffer", right: true, width: "w-[9%]", wideOnly: true }, { label: "From", right: true, width: "w-[11%]" }, { label: "Fee", width: "w-[10%]", usual: "By rules" }, { label: "Status", width: "w-[10%]", usual: "Offered" }, { label: "" }]}
                rows={menu.map((x) => ({ key: x.id, open: () => setEdit(x), sort: [x.name, KIND[x.kind], x.minutes, x.buffer, x.price], cells: [<span key="n" className="flex items-center gap-3"><ProductImage name={serviceImage(x)} sizes="40px" className="size-10 shrink-0 rounded-md" />{x.name}</span>, KIND[x.kind], x.minutes, x.buffer, peso(x.price), RULE[x.feeRule], x.active ? "Offered" : <Badge key="a" variant="secondary">Hidden</Badge>, <Button key="b" variant="ghost" aria-label={`Edit ${x.name}`} onClick={() => setEdit(x)}>Edit</Button>] }))}
              />
            </CardContent>
          </Card>
        ))}
        {!groups.length && <Nothing>No services match.</Nothing>}
      </div>
      <Dialog disablePointerDismissal open={!!edit} onOpenChange={(v) => !v && setEdit(null)}>
        {edit && (
          <DialogContent>
            <DialogHeader><DialogTitle>{edit.id ? "Edit service" : "New service"}</DialogTitle><DialogDescription>{getLounge(s, edit.loungeId).name}</DialogDescription></DialogHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const done = act((st) => {
                  const clean = { ...edit, name: edit.name.trim() };
                  if (edit.id) Object.assign(st.services.find((x) => x.id === edit.id)!, clean);
                  else st.services.push({ ...clean, id: `${edit.loungeId}-${st.nextId++}` });
                }, "Saved");
                if (done.ok) setEdit(null);
              }}
            >
              <FieldGroup>
                <TextField label="Name" required value={edit.name} onChange={(name) => setEdit({ ...edit, name })} hint={edit.kind === "drip" ? "Drip wording needs the doctor’s sign-off. No whitening claims." : undefined} />
                <div className="flex gap-3">
                  <SelectField label="Type" value={edit.kind} onChange={(kind) => setEdit({ ...edit, kind: kind as Kind, image: undefined })} options={(Object.keys(KIND) as Kind[]).filter((k) => k !== "drip" || edit.loungeId === "nest").map((k) => ({ value: k, label: KIND[k] }))} />
                  <TextField label="From price" type="number" min="1" required value={edit.price || ""} onChange={(v) => setEdit({ ...edit, price: Number(v) })} />
                </div>
                <fieldset>
                  <legend className="pb-2 text-sm font-medium">Picture</legend>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(PICTURES[edit.kind]).map(([name, label]) => (
                      <label key={name} className="cursor-pointer rounded-lg p-1 transition-shadow duration-150 has-checked:shadow-[inset_0_0_0_2px_var(--primary)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
                        <input type="radio" name="picture" className="sr-only" aria-label={label} checked={serviceImage(edit) === name} onChange={() => setEdit({ ...edit, image: name as ProductImageName })} />
                        <ProductImage name={name as ProductImageName} sizes="56px" className="size-14 rounded-lg" />
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="flex gap-3">
                  <TextField label="Minutes" type="number" min="5" step="5" required value={edit.minutes || ""} onChange={(v) => setEdit({ ...edit, minutes: Number(v) })} />
                  <TextField label="Buffer after" type="number" min="5" max="10" required value={edit.buffer || ""} onChange={(v) => setEdit({ ...edit, buffer: Number(v) })} />
                </div>
                <SelectField label="Reservation fee" value={edit.feeRule} onChange={(v) => setEdit({ ...edit, feeRule: v as Service["feeRule"] })} options={Object.entries(RULE).filter(([k]) => edit.kind !== "drip" || k !== "never").map(([value, label]) => ({ value, label }))} />
                <Switch className="flex-row-reverse justify-between px-0" label="Offered to customers" checked={edit.active} onToggle={() => setEdit({ ...edit, active: !edit.active })} />
                <Button size="cta" type="submit" disabled={!edit.name.trim()}>Save</Button>
              </FieldGroup>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
