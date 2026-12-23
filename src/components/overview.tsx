// Shared by the pages that sum up a day: the manager's Today and the group Overview. Rules: docs/DESIGN.md
import { peso } from "@/lib/demo/rules";

/** Key numbers beside the page title. Up to three, so they fit on a phone. */
export function Figures({ children }: { children: React.ReactNode }) {
  return <dl className="grid grid-cols-3 gap-x-4 max-sm:w-full sm:flex sm:gap-x-8">{children}</dl>;
}

export function Figure({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-sm text-muted-foreground">{label}</dt><dd className="text-xl font-medium whitespace-nowrap tabular-nums">{children}</dd></div>;
}

/** One thing to deal with: what it is, a short note, and its buttons. */
export function Task({ title, note, children }: { title: string; note: string; children?: React.ReactNode }) {
  return (
    <div className="row flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="min-w-0 grow basis-48"><p className="font-medium break-words">{title}</p><p className="text-sm text-muted-foreground">{note}</p></div>
      {children && <div className="flex gap-1">{children}</div>}
    </div>
  );
}

/** Pesos for a table cell. Zero is a grey dash, so real amounts stand out. */
export const amount = (n: number) => (n ? peso(n) : <><span aria-hidden data-none className="text-muted-foreground">—</span><span className="sr-only">{peso(0)}</span></>);

/** A count for a table cell. Zero is a grey dash too. */
export const count = (n: number) => n || <><span aria-hidden data-none className="text-muted-foreground">—</span><span className="sr-only">0</span></>;

/** A count with a bar. The words carry the meaning, the bar is for comparing rows. */
export function Progress({ done, of }: { done: number; of: number }) {
  if (!of) return <span className="text-muted-foreground">No visits</span>;
  return (
    <span className="flex items-center gap-3 text-foreground">
      <span aria-hidden className="h-1.5 w-20 overflow-hidden rounded-full bg-fill-strong @xl:w-32 @5xl:w-56"><span className="block h-full rounded-full bg-(--wine-mid)" style={{ width: `${(done / of) * 100}%` }} /></span>
      {done} of {of}
    </span>
  );
}
