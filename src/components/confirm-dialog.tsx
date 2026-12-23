"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** Asks once before something that can't be undone. The note says what will happen, money first. */
export function ConfirmDialog({ open, onOpenChange, title, note, action, onConfirm }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; note: string; action: string; onConfirm: () => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{note}</DialogDescription>
        </DialogHeader>
        <Button variant="destructive" size="cta" className="shadow-none" onClick={() => { onOpenChange(false); onConfirm(); }}>{action}</Button>
      </DialogContent>
    </Dialog>
  );
}
