"use client";

import { History, House, ShieldCheck, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";

export function GroupShell({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      items={[
        { href: "/group", label: "Overview", icon: House },
        { href: "/group/team", label: "Team and access", icon: Users },
        { href: "/group/roles", label: "Roles", icon: ShieldCheck },
        { href: "/group/activity", label: "Activity log", icon: History },
      ]}
    >
      {children}
    </AppShell>
  );
}
