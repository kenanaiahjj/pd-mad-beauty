"use client";

import { CalendarDays, ChartNoAxesColumn, House, MessageSquare, ReceiptText, Scissors, SlidersHorizontal, Store, Users, UserRound, WalletCards } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { reconcile } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { state } = useDemo();
  const problems = reconcile(state, state.day).filter((r) => r.problem && !r.resolved).length;
  return (
    <AppShell
      items={[
        { href: "/admin", label: "Today", icon: House },
        { href: "/admin/bookings", label: "Bookings", icon: CalendarDays },
        { href: "/admin/reconciliation", label: "Reconciliation", icon: ReceiptText, count: problems },
        { href: "/admin/fees", label: "Fees and refunds", icon: WalletCards },
        { href: "/admin/customers", label: "Customers and points", icon: UserRound },
        { href: "/admin/services", label: "Services", icon: Scissors },
        { href: "/admin/staff", label: "Staff schedules", icon: Users },
        { href: "/admin/rules", label: "Rules and pairs", icon: SlidersHorizontal },
        { href: "/admin/lounges", label: "Lounges", icon: Store },
        { href: "/admin/messages", label: "Messages", icon: MessageSquare },
        { href: "/admin/reports", label: "Reports", icon: ChartNoAxesColumn },
      ]}
    >
      {children}
    </AppShell>
  );
}
