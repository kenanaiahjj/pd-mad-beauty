"use client";

import { CalendarDays, CalendarPlus, ReceiptText, TicketCheck, UserPlus, UserRound } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useDemo } from "@/lib/demo/store";

export function DeskShell({ children }: { children: React.ReactNode }) {
  const { state } = useDemo();
  const locked = state.vouchers.filter((v) => ["locked", "awaiting_approval", "awaiting_customer"].includes(v.status)).length;
  return (
    <AppShell
      items={[
        { href: "/desk", label: "Calendar", icon: CalendarDays },
        { panel: { kind: "booking" }, label: "New booking", icon: CalendarPlus },
        { href: "/desk/customers", label: "Customers", icon: UserRound },
        { panel: { kind: "register" }, label: "Register", icon: UserPlus },
        { panel: { kind: "points" }, label: "Add points", icon: ReceiptText },
        { href: "/desk/voucher", label: "Vouchers", icon: TicketCheck, count: locked },
      ]}
    >
      {children}
    </AppShell>
  );
}
