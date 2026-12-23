"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/fluid/table";
import { SelectField } from "@/components/select-field";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Below its width a table turns into one block per row, with each heading beside its value.
// The row's button sits in the top corner, and empty values and dashes (data-none) are left out.
// The widths are measured: the narrowest room where the longest rows still fit. full 54rem, so an iPad on its side gets the table, wide 48rem, middle 41rem, medium 36rem
const STACK = {
  full: { show: "hidden @max-[54rem]:block", hide: "@max-[54rem]:hidden", bare: "@max-[54rem]:empty:hidden @max-[54rem]:has-data-none:hidden", head: "@max-[54rem]:hidden", block: "@max-[54rem]:block", row: "@max-[54rem]:relative @max-[54rem]:grid @max-[54rem]:gap-x-8 @max-[54rem]:border-b @max-[54rem]:py-3 @max-[54rem]:last:border-0 @lg:@max-[54rem]:grid-cols-2", cell: "@max-[54rem]:flex @max-[54rem]:min-h-8 @max-[54rem]:items-center @max-[54rem]:justify-between @max-[54rem]:gap-4 @max-[54rem]:border-0 @max-[54rem]:py-1 @max-[54rem]:text-right @max-[54rem]:whitespace-normal @max-[54rem]:before:shrink-0 @max-[54rem]:before:text-muted-foreground @max-[54rem]:before:content-[attr(data-label)]", full: "@max-[54rem]:col-span-full @max-[54rem]:justify-start @max-[54rem]:text-left @max-[54rem]:before:hidden", corner: "@max-[54rem]:absolute @max-[54rem]:top-2 @max-[54rem]:right-0 @max-[54rem]:border-0 @max-[54rem]:p-0 @max-[54rem]:pr-3 @max-[54rem]:[&_[data-variant=ghost]]:-mr-4", room: "@max-[54rem]:pr-24" },
  wide: { show: "hidden @max-3xl:block", hide: "@max-3xl:hidden", bare: "@max-3xl:empty:hidden @max-3xl:has-data-none:hidden", head: "@max-3xl:hidden", block: "@max-3xl:block", row: "@max-3xl:relative @max-3xl:grid @max-3xl:gap-x-8 @max-3xl:border-b @max-3xl:py-3 @max-3xl:last:border-0 @lg:@max-3xl:grid-cols-2", cell: "@max-3xl:flex @max-3xl:min-h-8 @max-3xl:items-center @max-3xl:justify-between @max-3xl:gap-4 @max-3xl:border-0 @max-3xl:py-1 @max-3xl:text-right @max-3xl:whitespace-normal @max-3xl:before:shrink-0 @max-3xl:before:text-muted-foreground @max-3xl:before:content-[attr(data-label)]", full: "@max-3xl:col-span-full @max-3xl:justify-start @max-3xl:text-left @max-3xl:before:hidden", corner: "@max-3xl:absolute @max-3xl:top-2 @max-3xl:right-0 @max-3xl:border-0 @max-3xl:p-0 @max-3xl:pr-3 @max-3xl:[&_[data-variant=ghost]]:-mr-4", room: "@max-3xl:pr-24" },
  middle: { show: "hidden @max-[41rem]:block", hide: "@max-[41rem]:hidden", bare: "@max-[41rem]:empty:hidden @max-[41rem]:has-data-none:hidden", head: "@max-[41rem]:hidden", block: "@max-[41rem]:block", row: "@max-[41rem]:relative @max-[41rem]:grid @max-[41rem]:gap-x-8 @max-[41rem]:border-b @max-[41rem]:py-3 @max-[41rem]:last:border-0 @lg:@max-[41rem]:grid-cols-2", cell: "@max-[41rem]:flex @max-[41rem]:min-h-8 @max-[41rem]:items-center @max-[41rem]:justify-between @max-[41rem]:gap-4 @max-[41rem]:border-0 @max-[41rem]:py-1 @max-[41rem]:text-right @max-[41rem]:whitespace-normal @max-[41rem]:before:shrink-0 @max-[41rem]:before:text-muted-foreground @max-[41rem]:before:content-[attr(data-label)]", full: "@max-[41rem]:col-span-full @max-[41rem]:justify-start @max-[41rem]:text-left @max-[41rem]:before:hidden", corner: "@max-[41rem]:absolute @max-[41rem]:top-2 @max-[41rem]:right-0 @max-[41rem]:border-0 @max-[41rem]:p-0 @max-[41rem]:pr-3 @max-[41rem]:[&_[data-variant=ghost]]:-mr-4", room: "@max-[41rem]:pr-24" },
  medium: { show: "hidden @max-xl:block", hide: "@max-xl:hidden", bare: "@max-xl:empty:hidden @max-xl:has-data-none:hidden", head: "@max-xl:hidden", block: "@max-xl:block", row: "@max-xl:relative @max-xl:block @max-xl:border-b @max-xl:py-3 @max-xl:last:border-0", cell: "@max-xl:flex @max-xl:min-h-8 @max-xl:items-center @max-xl:justify-between @max-xl:gap-4 @max-xl:border-0 @max-xl:py-1 @max-xl:text-right @max-xl:whitespace-normal @max-xl:before:shrink-0 @max-xl:before:text-muted-foreground @max-xl:before:content-[attr(data-label)]", full: "@max-xl:justify-start @max-xl:text-left @max-xl:before:hidden", corner: "@max-xl:absolute @max-xl:top-2 @max-xl:right-0 @max-xl:border-0 @max-xl:p-0 @max-xl:pr-3 @max-xl:[&_[data-variant=ghost]]:-mr-4", room: "@max-xl:pr-24" },
  never: { show: "hidden", hide: "", bare: "", head: "", block: "", row: "", cell: "", full: "", corner: "", room: "" },
};

/** `width` lines columns up between tables. When rows stack, `wideOnly` is left out, and so is `usual`, the value not worth a line. */
type Column = { label: string; right?: boolean; width?: string; wideOnly?: boolean; usual?: string };

type Sortable = string | number;
type Row = { key: string; cells: React.ReactNode[]; /** What each column sorts by. Leave a gap for one that shouldn't sort. */ sort?: (Sortable | undefined)[]; /** What a click anywhere on the row does. Keep a button in the row for the keyboard. */ open?: () => void };

/** A table whose row highlight follows the pointer. Numbers go in columns marked "right". Roles are spelled out because the stacked layout would drop them. */
export function DataTable({ head, rows: given, total, empty = "Nothing here yet.", stack = head.length > 4 ? "wide" : head.length > 3 ? "medium" : "never", page }: { head: Column[]; rows: Row[]; /** One last line that adds the rows up. */ total?: React.ReactNode[]; empty?: string; stack?: keyof typeof STACK; /** How many rows to show at first. The rest come with Show more. */ page?: number }) {
  const [order, setOrder] = useState<{ by: number; down: boolean } | null>(null);
  const [shown, setShown] = useState(page ?? Infinity);
  const sorted = order
    ? [...given].sort((a, b) => {
        const [x, y] = [a.sort?.[order.by] ?? "", b.sort?.[order.by] ?? ""];
        return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * (order.down ? -1 : 1);
      })
    : given;
  const rows = sorted.slice(0, shown);
  // Numbers start with the highest, names with A. A third click goes back to the page's own order.
  const sortBy = (by: number) => setOrder((now) => {
    const first = typeof given[0].sort?.[by] === "number";
    return now?.by !== by ? { by, down: first } : now.down === first ? { by, down: !first } : null;
  });
  if (!rows.length) return <p className="py-6 text-center text-muted-foreground">{empty}</p>;
  const as = STACK[stack];
  return (
    // Runs 12px past the card's text on both sides, so the row highlight has room
    <div className="@container -mx-3 overflow-x-auto [--ring-offset:-2px]">
      {/* Stacked rows have no headings to tap */}
      {given.length > 5 && given[0].sort && (
        <div className={cn("px-3 pt-0.5 pb-1", as.show)}>
          <SelectField compact label="Sort by" className="w-48 [&_button]:bg-muted" value={order ? String(order.by) : ""} onChange={(v) => setOrder(v ? { by: Number(v), down: typeof given[0].sort![Number(v)] === "number" } : null)} options={[{ value: "", label: "Usual order" }, ...head.flatMap((h, i) => (given[0].sort![i] === undefined ? [] : [{ value: String(i), label: `By ${h.label.toLowerCase()}` }]))]} />
        </div>
      )}
      <Table role="table" className={cn("tabular-nums", as.block)}>
        <TableHeader role="rowgroup" className={as.head}>
          <TableRow role="row">{head.map((h, i) => {
            const on = order?.by === i;
            const Arrow = on && !order.down ? ArrowUp : ArrowDown;
            return (
              <TableHead key={i} role="columnheader" aria-sort={on ? (order.down ? "descending" : "ascending") : undefined} className={cn("align-bottom font-normal text-muted-foreground", h.right && "text-right", h.width)}>
                {given[0].sort?.[i] === undefined ? h.label || <span className="sr-only">Actions</span> : (
                  <button type="button" onClick={() => sortBy(i)} className={cn("group/sort relative -my-2 cursor-pointer rounded-md py-2 align-bottom [text-align:inherit] hover:text-foreground", on && "font-medium text-foreground")}>
                    {h.label}<Arrow aria-hidden className={cn("absolute bottom-2.5 size-3.5", h.right ? "right-full mr-0.5" : "left-full ml-0.5", !on && "opacity-0 group-hover/sort:opacity-60 group-focus-visible/sort:opacity-60 pointer-coarse:opacity-40")} />
                  </button>
                )}
              </TableHead>
            );
          })}</TableRow>
        </TableHeader>
        <TableBody role="rowgroup" className={as.block}>
          {rows.map((r, n) => <TableRow key={r.key} role="row" index={n} className={cn(n === rows.length - 1 && !total && "*:border-b-0", r.open && "cursor-pointer", as.row)} onClick={r.open && ((e) => {
            // Its own buttons do their own thing, and selecting text to copy isn't a click
            if (!(e.target as Element).closest("a, button, input") && !getSelection()?.toString()) r.open!();
          })}>{r.cells.map((c, i) => <TableCell key={i} role="cell" data-label={head[i].label} className={cn(i ? "whitespace-nowrap" : "min-w-32", (!i || head[i].right) && "text-foreground", head[i].right && "text-right", !i && "font-medium", as.bare, head[i].label ? as.cell : cn("text-right text-foreground [&_[data-variant=ghost]]:-mr-2", as.corner), !i && as.full, !i && !head.at(-1)!.label && r.cells.at(-1) && as.room, (head[i].wideOnly || (head[i].usual && c === head[i].usual)) && as.hide)}>{c}</TableCell>)}</TableRow>)}
          {total && <TableRow role="row" className={cn("*:border-b-0", as.row)}>{total.map((c, i) => <TableCell key={i} role="cell" data-label={head[i].label} className={cn("font-medium text-foreground", head[i].right && "text-right", as.bare, as.cell, !i && as.full)}>{c}</TableCell>)}</TableRow>}
        </TableBody>
      </Table>
      {sorted.length > rows.length && (
        <div className="sticky left-0 flex flex-wrap items-center justify-center gap-3 px-3 pt-4">
          <span className="text-sm text-muted-foreground tabular-nums">{rows.length} of {sorted.length}</span>
          <Button variant="outline" onClick={() => setShown(shown + page!)}>Show more</Button>
        </div>
      )}
    </div>
  );
}

/** A CSV file. Cells that a spreadsheet would run as a formula are made plain text. */
export function csvHref(rows: (string | number)[][]) {
  const cell = (v: string | number) => `"${(typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v)).replace(/"/g, '""')}"`;
  return `data:text/csv;charset=utf-8,${encodeURIComponent(rows.map((r) => r.map(cell).join(",")).join("\n"))}`;
}
