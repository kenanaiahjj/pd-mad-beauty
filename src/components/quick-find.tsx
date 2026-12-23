"use client";

import { Search, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { NavItem } from "@/components/app-shell";
import { usePanels } from "@/components/panels";
import { Glide } from "@/components/fluid/glide";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLeave } from "@/components/unsaved";
import { searchCustomers } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { cn } from "@/lib/utils";

/** Jump to a customer or a page from anywhere. Opens with Cmd K or Ctrl K. `compact` is only the icon. */
export function QuickFind({ items, onGo, compact, className }: { items: NavItem[]; onGo: () => void; compact?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <>
      {compact ? <Button variant="ghost" size="icon" className={className} onClick={() => setOpen(true)} aria-label="Find" title="Find" aria-keyshortcuts="Meta+K Control+K"><Search strokeWidth={1.6} /></Button> : <Button variant="outline" className={className} onClick={() => setOpen(true)} aria-keyshortcuts="Meta+K Control+K">
        <Search data-icon="inline-start" />Find<kbd className="ml-auto font-sans text-xs text-muted-foreground pointer-coarse:hidden">⌘K</kbd>
      </Button>}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Find</DialogTitle>
            <DialogDescription>A customer or a page.</DialogDescription>
          </DialogHeader>
          <Results items={items} onGo={() => { setOpen(false); onGo(); }} />
        </DialogContent>
      </Dialog>
    </>
  );
}

function Results({ items, onGo }: { items: NavItem[]; onGo: () => void }) {
  const { state } = useDemo();
  const router = useRouter();
  const { show } = usePanels();
  const leave = useLeave();
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const text = query.trim().toLowerCase();
  const found = [
    ...(text ? searchCustomers(state, query).slice(0, 6).map((c) => ({ key: c.id, go: () => show({ kind: "customer", id: c.id }), label: c.name, note: c.email, icon: UserRound })) : []),
    ...items.filter((i) => i.label.toLowerCase().includes(text)).map((i) => ({ key: i.label, go: () => (i.href ? leave(() => router.push(i.href!)) : show(i.panel!)), label: i.label, note: "", icon: i.icon })),
  ];
  const pick = (go: () => void) => { onGo(); go(); };
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <TextField
        label="Search" type="search" autoComplete="off" autoFocus placeholder="Name, email, mobile or page" value={query}
        onChange={(v) => { setQuery(v); setAt(0); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setAt(Math.min(at + 1, found.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setAt(Math.max(at - 1, 0)); }
          else if (e.key === "Enter" && found[at]) { e.preventDefault(); pick(found[at].go); }
        }}
      />
      <Glide className="max-h-[50dvh] overflow-y-auto">
        <ul>
          {found.map(({ key, go, label, note, icon: Icon }, i) => (
            <li key={key} data-glide ref={i === at ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}>
              <button type="button" onClick={() => pick(go)} className={cn("flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left", i === at && "bg-hover")}>
                <Icon className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.6} />
                <span className="min-w-0"><span className="block truncate font-medium">{label}</span>{note && <span className="block truncate text-sm text-muted-foreground">{note}</span>}</span>
              </button>
            </li>
          ))}
        </ul>
      </Glide>
      {!found.length && <p role="status" className="text-muted-foreground">Nothing found.</p>}
    </div>
  );
}
