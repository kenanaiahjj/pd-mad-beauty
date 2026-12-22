"use client";

import { useSearchParams } from "next/navigation";
import { CalendarScreen } from "@/components/desk/calendar-screen";
import { OpenPanel } from "@/components/panels";

/** The calendar with a panel already open, for direct links to a task. */
export function Opened({ kind }: { kind: "booking" | "register" | "points" }) {
  const query = useSearchParams();
  const customerId = query.get("customer") ?? undefined;
  return (
    <>
      <OpenPanel at="/desk" panel={kind === "points" ? { kind, customerId, bookingId: query.get("booking") ?? undefined, how: query.get("how") === "qr" ? "qr" : undefined } : kind === "booking" ? { kind, customerId } : { kind }} />
      <CalendarScreen />
    </>
  );
}
