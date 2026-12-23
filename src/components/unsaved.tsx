"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useEffectEvent, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Leave = { mark: (id: string, layer: number) => () => void; /** Goes ahead, or asks first when a form at this layer or above has changes. */ leave: (go: () => void, layer?: number) => void };

const Context = createContext<Leave | null>(null);
/** 0 is the page. Each panel over it has its own, higher number. */
export const UnsavedLayer = createContext(0);

export function useLeave() {
  const value = useContext(Context);
  if (!value) throw new Error("useLeave needs an UnsavedProvider above it.");
  return value.leave;
}

/** Asks before a page or panel with these changes closes. */
export function useUnsaved(changed: boolean) {
  const value = useContext(Context);
  const layer = useContext(UnsavedLayer);
  const id = useId();
  const mark = value?.mark;
  useEffect(() => (changed ? mark?.(id, layer) : undefined), [changed, id, layer, mark]);
}

export function UnsavedProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [marks] = useState(() => new Map<string, number>());
  const [next, setNext] = useState<{ go: () => void } | null>(null);
  const [open, setOpen] = useState(false);
  const [value] = useState<Leave>(() => ({
    mark(id, layer) {
      marks.set(id, layer);
      return () => void marks.delete(id);
    },
    leave(go, layer = 0) {
      if (![...marks.values()].some((at) => at >= layer)) return go();
      setNext({ go });
      setOpen(true);
    },
  }));

  // Every link in the app, before Next.js follows it
  const onClick = useEffectEvent((e: MouseEvent) => {
    const link = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
    if (!link || !marks.size || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target || link.hasAttribute("download")) return;
    if (link.origin !== location.origin || link.pathname === location.pathname) return;
    e.preventDefault();
    e.stopPropagation();
    value.leave(() => router.push(link.pathname + link.search));
  });
  useEffect(() => {
    const click = (e: MouseEvent) => onClick(e);
    const unload = (e: BeforeUnloadEvent) => { if (marks.size) e.preventDefault(); };
    document.addEventListener("click", click, true);
    window.addEventListener("beforeunload", unload);
    return () => {
      document.removeEventListener("click", click, true);
      window.removeEventListener("beforeunload", unload);
    };
  }, [marks]);

  return (
    <Context value={value}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Leave without saving?</DialogTitle>
            <DialogDescription>Your changes will be lost.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={() => { setOpen(false); next?.go(); }}>Leave</Button>
            <Button onClick={() => setOpen(false)}>Keep editing</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Context>
  );
}
