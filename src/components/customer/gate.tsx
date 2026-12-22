"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loading } from "@/components/loading";
import { track } from "@/lib/demo/rules";
import { run, useDemo } from "@/lib/demo/store";
import { ConfirmDiscount } from "./confirm-discount";

export function CustomerGate({ children }: { children: React.ReactNode }) {
  const { state } = useDemo();
  const router = useRouter();
  const path = usePathname();
  const signedIn = state.customers.some((c) => c.id === state.customerId);
  const open = path === "/start";

  useEffect(() => {
    if (!signedIn && !open) router.replace(`/start?next=${encodeURIComponent(path + window.location.search)}`);
  }, [signedIn, open, path, router]);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    if (["utm_source", "utm_campaign", "utm_medium"].some(k => query.has(k))) {
      run(s => {
        s.utm = { source: query.get("utm_source") ?? "", medium: query.get("utm_medium") ?? "", campaign: query.get("utm_campaign") ?? "" };
      });
    }
    function installed() {
      run((s, now) => {
        const id = new URLSearchParams(window.location.search).get("id");
        const visit = s.bookings.find(b => b.id === id && b.customerId === s.customerId);
        track(s, now, "PWA Installed", "pwa", { customer_id: s.customerId, lounge_id: visit?.loungeId ?? "group" });
      });
    }
    window.addEventListener("appinstalled", installed);
    return () => window.removeEventListener("appinstalled", installed);
  }, [path]);

  if (!signedIn && !open) return <Loading />;
  return (
    <>
      {children}
      {signedIn && <ConfirmDiscount />}
    </>
  );
}
