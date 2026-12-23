"use client";

import { Combobox } from "@base-ui/react/combobox";
import { Check, ChevronDown, Search } from "lucide-react";
import { useMemo } from "react";
import { Elevated } from "@/components/fluid/lib/elevated";
import { matches } from "@/lib/search";
import { cn } from "@/lib/utils";

type Option = { value: string; label: string };

/** A select for long lists: the same field, with a search box on top of the list. SelectField switches to it by itself. */
export function SearchSelect({ id, label, value, onChange, options, className }: { id: string; label: string; value: string; onChange: (value: string) => void; options: Option[]; className?: string }) {
  const chosen = useMemo(() => options.find((o) => o.value === value) ?? null, [options, value]);
  return (
    <Combobox.Root items={options} value={chosen} onValueChange={(o: Option | null) => o && onChange(o.value)} isItemEqualToValue={(a: Option, b: Option) => a.value === b.value} filter={(o: Option, query: string) => matches(o.label, query)} autoHighlight>
      <Combobox.Trigger id={id} className={cn("group flex cursor-pointer items-center justify-between gap-2 text-left outline-none", className)}>
        <span className="min-w-0 grow truncate">{chosen?.label ?? "Choose"}</span>
        <ChevronDown aria-hidden strokeWidth={2} className="size-4 shrink-0 text-muted-foreground transition-colors duration-80 group-hover:text-foreground" />
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner align="start" sideOffset={6} className="z-[var(--z-popover,60)] outline-none">
          <Combobox.Popup
            aria-label={label}
            render={<Elevated offset={2} shadowLevel={3} />}
            className="flex max-h-[min(24rem,var(--available-height))] w-[max(var(--anchor-width),min(17rem,100vw-2rem))] origin-(--transform-origin) flex-col overflow-hidden rounded-[22px] outline-none transition-[opacity,scale] duration-150 ease-out data-ending-style:opacity-0 data-ending-style:duration-100 data-starting-style:scale-[0.97] data-starting-style:opacity-0"
          >
            <div className="relative shrink-0 border-b">
              <Search aria-hidden strokeWidth={1.6} className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
              <Combobox.Input aria-label={`Search ${label.toLowerCase()}`} placeholder="Search" className="h-12 w-full bg-transparent pr-4 pl-10.5 text-base outline-none placeholder:text-muted-foreground" />
            </div>
            <Combobox.Empty className="px-4 py-5 text-center text-[15px] text-muted-foreground empty:p-0">No match.</Combobox.Empty>
            <Combobox.List className="min-h-0 overflow-y-auto overscroll-contain p-1.5 empty:p-0">
              {(o: Option) => (
                <Combobox.Item key={o.value} value={o} className="flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 py-2 text-[15px] leading-snug outline-none data-highlighted:bg-hover data-selected:font-medium pointer-coarse:min-h-11">
                  <span className="min-w-0">{o.label}</span>
                  <Combobox.ItemIndicator><Check aria-hidden strokeWidth={2} className="size-4 text-primary" /></Combobox.ItemIndicator>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
