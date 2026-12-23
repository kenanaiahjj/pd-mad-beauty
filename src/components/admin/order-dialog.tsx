"use client";

import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { Reorder, useDragControls } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Item = { id: string; name: string };
type Group = { label?: string; items: Item[] };

/** Puts things in the order customers see them: drag by the handle, or use the arrows. Things stay inside their group. */
export function OrderDialog({ title, note, groups, onClose, onSave }: { title: string; note: string; groups: Group[]; onClose: () => void; /** Every id in its new order. Returns whether it was saved. */ onSave: (ids: string[]) => boolean }) {
  const [lists, setLists] = useState(groups.map((g) => g.items));
  const [said, setSaid] = useState("");
  const set = (at: number, items: Item[]) => setLists(lists.map((l, i) => (i === at ? items : l)));
  const move = (at: number, from: number, to: number) => {
    const items = [...lists[at]];
    items.splice(to, 0, ...items.splice(from, 1));
    set(at, items);
    setSaid(`${items[to].name}, ${to + 1} of ${items.length}`);
  };
  const same = lists.every((l, i) => l.every((x, j) => x.id === groups[i].items[j].id));
  return (
    <Dialog disablePointerDismissal open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="flex max-h-[90dvh] flex-col">
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{note}</DialogDescription></DialogHeader>
        <div className="-mx-2 flex min-h-0 flex-col gap-5 overflow-y-auto px-2">
          {lists.map((items, at) => (
            <section key={groups[at].label ?? at}>
              {groups[at].label && <h3 className="pb-1 text-sm text-muted-foreground">{groups[at].label}</h3>}
              <Reorder.Group as="ul" axis="y" values={items} onReorder={(next) => set(at, next)} className="flex flex-col">
                {items.map((x, i) => <Row key={x.id} item={x} first={i === 0} last={i === items.length - 1} onMove={(by) => move(at, i, i + by)} />)}
              </Reorder.Group>
            </section>
          ))}
        </div>
        <p role="status" className="sr-only">{said}</p>
        <Button size="cta" disabled={same} onClick={() => onSave(lists.flat().map((x) => x.id)) && onClose()}>Save</Button>
      </DialogContent>
    </Dialog>
  );
}

function Row({ item, first, last, onMove }: { item: Item; first: boolean; last: boolean; onMove: (by: number) => void }) {
  const drag = useDragControls();
  return (
    <Reorder.Item as="li" value={item} dragListener={false} dragControls={drag} className="relative flex min-h-13 items-center gap-1 rounded-xl bg-card">
      {/* The arrows do the same from the keyboard */}
      <span aria-hidden onPointerDown={(e) => { e.preventDefault(); drag.start(e); }} className="-ml-2 grid size-11 shrink-0 cursor-grab touch-none place-items-center text-muted-foreground active:cursor-grabbing"><GripVertical strokeWidth={1.6} className="size-5" /></span>
      <span className="min-w-0 grow font-medium">{item.name}</span>
      <Button variant="ghost" size="icon" aria-label={`Move ${item.name} up`} disabled={first} onClick={() => onMove(-1)}><ArrowUp strokeWidth={1.6} /></Button>
      <Button variant="ghost" size="icon" aria-label={`Move ${item.name} down`} disabled={last} onClick={() => onMove(1)}><ArrowDown strokeWidth={1.6} /></Button>
    </Reorder.Item>
  );
}
