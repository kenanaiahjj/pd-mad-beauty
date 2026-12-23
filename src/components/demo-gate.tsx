"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Loading } from "@/components/loading";
import { useIsMobile } from "@/hooks/use-mobile";
import { Toaster } from "@/components/ui/sonner";
import { useSnapshot } from "@/lib/demo/store";

function watchOnline(change: () => void) {
  window.addEventListener("online", change);
  window.addEventListener("offline", change);
  return () => {
    window.removeEventListener("online", change);
    window.removeEventListener("offline", change);
  };
}

/** Sample data lives in the browser, so screens wait until it has loaded. */
export function DemoGate({ staff, children }: { /** On a computer, messages sit in the empty bottom corner. On tablets and phones buttons end up there, so messages show at the top. */ staff?: boolean; children: React.ReactNode }) {
  const ready = useSnapshot() !== null;
  const online = useSyncExternalStore(watchOnline, () => navigator.onLine, () => true);
  const narrow = useIsMobile();
  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js").catch(console.error);
  }, []);
  return (
    <>
      {!online && <p role="status" className="sticky top-0 z-30 bg-warn px-4 py-2 text-center text-sm text-warn-foreground">You’re offline. Some things may not work until you reconnect.</p>}
      {ready ? children : <Loading />}
      {staff ? <Toaster position={narrow ? "top-center" : "bottom-left"} /> : <Toaster position="top-center" />}
    </>
  );
}
