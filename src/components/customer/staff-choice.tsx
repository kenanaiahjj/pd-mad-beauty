"use client";

import { Check, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import { ProductImage } from "@/components/product-image";
import { TextField } from "@/components/text-field";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { serviceImage } from "@/lib/demo/rules";
import { matches } from "@/lib/search";
import type { Service } from "@/lib/demo/types";
import { useLang } from "./use-me";

/** Someone who does the service, with their next open time. */
export type Person = { id: string; name: string; next: { day: string; start: number } | null };

/** A team up to this size is simply listed. A larger one shows the first few, and the rest in a sheet with a search. */
const SMALL = 7;
const FIRST = 5;

const soonest = (a: Person, b: Person) => (a.next?.day ?? "9").localeCompare(b.next?.day ?? "9") || (a.next?.start ?? 0) - (b.next?.start ?? 0);

/** Who does one service. "any" is anyone. */
export function StaffChoice({ service, people, value, onChange, anyone, when }: { service: Service; people: Person[]; value: string; onChange: (id: string) => void; anyone: Person["next"]; when: (next: Person["next"]) => string }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const large = people.length > SMALL;
  const sorted = large ? [...people].sort(soonest) : people;
  const first = large ? sorted.slice(0, FIRST) : sorted;
  // Someone picked from the full list joins the short one, so the choice stays in view
  const picked = people.find((x) => x.id === value);
  const short = picked && !first.includes(picked) ? [picked, ...first.slice(0, FIRST - 1)] : first;
  const found = sorted.filter((x) => matches(x.name, query));
  const any = { id: "any", name: t("Anyone", "Kahit sino"), next: anyone };

  const rows = (shown: Person[], choose: (id: string) => void) => (
    <ToggleGroup aria-label={service.name} variant="slot" value={[value]} onValueChange={(v) => v[0] && choose(v[0])} spacing={1} className="-mx-3 grid w-[calc(100%+1.5rem)] grid-cols-1 rounded-none">
      {shown.map((x) => (
        <ToggleGroupItem key={x.id} value={x.id} className="h-auto justify-between gap-4 rounded-xl bg-transparent px-3 py-2.5 text-left text-base whitespace-normal aria-pressed:border-transparent aria-pressed:text-foreground">
          <span className="min-w-0">
            <span className="block font-medium">{x.name}</span>
            <span className="block text-sm font-normal text-muted-foreground tabular-nums">{when(x.next)}</span>
          </span>
          <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full border-[1.5px] border-muted-foreground/40 text-transparent transition-colors duration-150 group-aria-pressed/toggle:border-primary group-aria-pressed/toggle:bg-primary group-aria-pressed/toggle:text-white">
            <Check strokeWidth={2.4} className="size-3.5" />
          </span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );

  return (
    <section className="mx-4 rounded-3xl bg-card px-5 pt-6 pb-4">
      <h2 className="title flex items-center gap-4 pb-3"><ProductImage name={serviceImage(service)} sizes="56px" className="size-14 shrink-0 rounded-lg" />{service.name}</h2>
      {rows([any, ...short], onChange)}
      {large && (
        <button type="button" onClick={() => { setQuery(""); setOpen(true); }} className="mt-1 flex min-h-13 w-full cursor-pointer items-center justify-between rounded-xl text-left font-medium outline-none">
          {t(`All ${people.length} staff`, `Lahat ng ${people.length} staff`)}<ChevronRight aria-hidden strokeWidth={1.6} className="size-5 text-muted-foreground" />
        </button>
      )}
      {large && (
        <Dialog open={open} onOpenChange={setOpen}>
          {/* The list gets the focus, or the keyboard would cover it straight away */}
          <DialogContent initialFocus={list} className="gap-4 pb-0">
            <DialogHeader><DialogTitle>{service.name}</DialogTitle></DialogHeader>
            <TextField compact className="[&_input]:bg-muted" label={t("Search staff", "Maghanap ng staff")} placeholder={t("Search staff", "Maghanap ng staff")} type="search" autoComplete="off" value={query} onChange={setQuery} />
            <div ref={list} tabIndex={-1} className="-mx-6 h-[56dvh] overflow-y-auto overscroll-contain px-6 pb-6 outline-none [--ring-offset:-2px]">
              {found.length ? rows(found, (id) => { onChange(id); setOpen(false); }) : <p role="status" className="py-6 text-center text-muted-foreground">{t("No one by that name.", "Walang may ganyang pangalan.")}</p>}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
