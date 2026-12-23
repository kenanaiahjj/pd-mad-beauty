"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useEffectEvent, useRef, useState } from "react";
import { BookingDetails } from "@/components/booking-sheet";
import type { Found } from "@/components/customer-search";
import { CustomerCard } from "@/components/desk/customers-screen";
import { Sale } from "@/components/desk/points-screen";
import { Register } from "@/components/desk/register-screen";
import { VoucherCounter } from "@/components/desk/voucher-screen";
import { NewBooking, type Slot } from "@/components/new-booking";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { UnsavedLayer, UnsavedProvider, useLeave } from "@/components/unsaved";
import { getStaff } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { clock, dateLabel } from "@/lib/demo/time";

export type Panel =
  | { kind: "booking"; customerId?: string; /** The empty time tapped on the calendar. */ slot?: Slot; /** Booked by the signed-in staff member. */ own?: boolean }
  | { kind: "register"; /** Set when another panel is waiting for the new customer. */ onDone?: (id: string) => void }
  | { kind: "points"; customerId?: string; bookingId?: string; how?: Found }
  | { kind: "voucher"; code?: string }
  | { kind: "visit"; id: string; /** Opened by the staff member it is with. */ own?: boolean }
  | { kind: "customer"; id: string; how?: Found };

type Layer = { key: number; open: boolean; panel: Panel };
type Panels = { show: (panel: Panel) => void; /** Swap the front panel for another. */ swap: (panel: Panel) => void; close: () => void; busy: boolean };

const Context = createContext<Panels | null>(null);

/** Opens staff tasks over the current page, so nobody loses their place: beside it on a desktop, in the middle on a tablet, full screen on a phone. */
export function usePanels() {
  const panels = useContext(Context);
  if (!panels) throw new Error("usePanels needs a PanelProvider above it.");
  return panels;
}

const same = (a: Panel, b: Panel) => JSON.stringify(a) === JSON.stringify(b);

export function PanelProvider({ children }: { children: React.ReactNode }) {
  return <UnsavedProvider><Panels>{children}</Panels></UnsavedProvider>;
}

function Panels({ children }: { children: React.ReactNode }) {
  const [layers, setLayers] = useState<Layer[]>([]);
  const next = useRef(0);
  const live = (all: Layer[]) => all.filter((l) => l.open);
  const add = (all: Layer[], panel: Panel) => {
    const front = all.at(-1);
    return front && same(front.panel, panel) ? all : [...all, { key: next.current, open: true, panel }];
  };
  const value: Panels = {
    show: (panel) => { next.current++; setLayers((all) => add(live(all), panel)); },
    swap: (panel) => { next.current++; setLayers((all) => [...live(all).slice(0, -1), { key: next.current, open: true, panel }]); },
    close: () => setLayers((all) => { const front = live(all).at(-1); return all.map((l) => (l === front ? { ...l, open: false } : l)); }),
    busy: layers.some((l) => l.open),
  };
  return (
    <Context value={value}>
      {children}
      <Stack layers={layers} onClose={(key) => setLayers((all) => all.map((l) => (l.key >= key ? { ...l, open: false } : l)))} onGone={(key) => setLayers((all) => all.filter((l) => l.key < key))} />
    </Context>
  );
}

/** Each panel sits inside the one below it, so closing the front one leaves the rest as they were. */
function Stack({ layers: [layer, ...rest], onClose, onGone }: { layers: Layer[]; onClose: (key: number) => void; onGone: (key: number) => void }) {
  const leave = useLeave();
  if (!layer) return null;
  const form = !["visit", "customer"].includes(layer.panel.kind);
  return (
    <Sheet key={layer.key} open={layer.open} onOpenChange={(open) => !open && leave(() => onClose(layer.key), layer.key)} onOpenChangeComplete={(open) => !open && onGone(layer.key)} disablePointerDismissal={form}>
      <SheetContent data-panel data-covered={rest.some((l) => l.open) || undefined} className="@container w-full gap-5 overflow-y-auto overscroll-contain bg-background pr-[env(safe-area-inset-right)] data-[side=right]:w-full sm:data-[side=right]:max-w-lg">
        <UnsavedLayer value={layer.key}><Body panel={layer.panel} /></UnsavedLayer>
        <Stack layers={rest} onClose={onClose} onGone={onGone} />
      </SheetContent>
    </Sheet>
  );
}

function Body({ panel }: { panel: Panel }) {
  const { state: s } = useDemo();
  const { swap, close } = usePanels();
  switch (panel.kind) {
    case "booking": {
      const { slot, own } = panel;
      return (
        <Frame title="New booking" note={slot ? `${dateLabel(slot.day)}${slot.start >= 0 ? `, ${clock(slot.start)} with ${getStaff(s, slot.staffId).name}` : ""}` : own ? "Booked by you" : "Walk-in, phone or Messenger"}>
          <NewBooking
            source={own ? "staff" : "receptionist"}
            loungeId={own ? getStaff(s, s.staffId).loungeId : undefined}
            customerId={panel.customerId}
            slot={slot}
            onDone={(id) => (own ? close() : swap({ kind: "visit", id }))}
          />
        </Frame>
      );
    }
    case "register":
      return <Frame title="Register a customer" note="They can book right away"><Register onDone={panel.onDone && ((id) => { panel.onDone!(id); close(); })} /></Frame>;
    case "points":
      return <Frame title={panel.bookingId ? "Complete visit" : "Add points"} note="From the POS receipt"><Sale customerId={panel.customerId} how={panel.how} bookingId={panel.bookingId} onDone={close} /></Frame>;
    case "voucher":
      return <Frame title="Use a voucher" note="Code, then receipt"><VoucherCounter code={panel.code} /></Frame>;
    case "customer":
      // Still closing after they were removed
      if (!s.customers.some((c) => c.id === panel.id)) return null;
      return <Frame title="Customer card" note="Points, visits and notes"><CustomerCard id={panel.id} how={panel.how} /></Frame>;
    case "visit":
      return <BookingDetails id={panel.id} own={panel.own} />;
  }
}

function Frame({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <>
      <SheetHeader className="p-6 pb-0">
        <SheetTitle className="display pr-12 text-[1.625rem]">{title}</SheetTitle>
        <SheetDescription>{note}</SheetDescription>
      </SheetHeader>
      <div className="px-3 pb-[max(2rem,calc(env(safe-area-inset-bottom)+0.75rem))] text-[15px] sm:px-4">{children}</div>
    </>
  );
}

/** Keeps old addresses such as /desk/new working: the page behind loads and the panel opens on top. */
export function OpenPanel({ panel, at }: { panel: Panel; at: string }) {
  const { show } = usePanels();
  const router = useRouter();
  const open = useEffectEvent(() => { show(panel); router.replace(at); });
  useEffect(() => { open(); }, []);
  return null;
}
