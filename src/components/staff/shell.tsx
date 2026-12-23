"use client";

import { Plus } from "lucide-react";
import { MotionConfig } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Glide } from "@/components/fluid/glide";
import { PanelProvider, usePanels } from "@/components/panels";
import { SelectField } from "@/components/select-field";
import { Button } from "@/components/ui/button";
import { getStaff, hasLeft } from "@/lib/demo/rules";
import { run, useDemo } from "@/lib/demo/store";
import { cn } from "@/lib/utils";

export const isClinical = (role: string) => role === "Nurse" || role === "Doctor";

export function StaffShell({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user"><PanelProvider><Shell>{children}</Shell></PanelProvider></MotionConfig>;
}

function Shell({ children }: { children: React.ReactNode }) {
  const { state: s } = useDemo();
  const path = usePathname();
  const { show } = usePanels();
  const me = getStaff(s, s.staffId);
  const waiting = s.bookings.filter((b) => b.status === "pending_review").length;
  const tabs = [
    { href: "/me", label: "My day" },
    { href: "/me/clients", label: "Clients" },
    { href: "/me/alerts", label: "Alerts" },
    { href: "/me/profile", label: "Profile" },
    ...(isClinical(me.role) ? [{ href: "/me/clinical", label: `Checks${waiting ? ` (${waiting})` : ""}` }] : []),
  ];
  return (
    <div className="mx-auto min-h-dvh w-full max-w-[560px] px-4 pt-[max(env(safe-area-inset-top),20px)] pb-28 sm:pb-16">
      {/* For the preview only: real sign-in opens your own day */}
      <div className="flex flex-wrap items-center gap-x-3 px-1 pb-4 sm:flex-nowrap">
        <p className="shrink-0 font-medium">Staff view</p>
        <SelectField compact label="Preview as" className="max-sm:order-last max-sm:-mx-1 max-sm:w-[calc(100%+0.5rem)]" value={s.staffId} onChange={(id) => run((st) => void (st.staffId = id))} options={s.staff.filter((x) => !hasLeft(x, s.day) || x.id === s.staffId).map((x) => ({ value: x.id, label: `${x.name}, ${x.role}` }))} />
        <Link href="/desk" className="ml-auto shrink-0 py-3 text-sm text-muted-foreground underline underline-offset-4">Switch to reception</Link>
      </div>
      <nav aria-label="Staff" className="flex items-start gap-2 pb-5">
        <Glide axis="xy" radius="rounded-full" marked={tabs.findIndex((t) => t.href === path)} markClassName="bg-card shadow-(--shadow-float)" className="flex grow flex-wrap">
        {tabs.map((t) => <Link key={t.href} data-glide href={t.href} aria-current={path === t.href ? "page" : undefined} className={cn("flex h-11 items-center rounded-full px-2.5 text-[15px] sm:px-4", "transition-[color] duration-100", path !== t.href && "text-muted-foreground")}>{t.label}</Link>)}
        </Glide>
        <Button aria-label="New booking" className={cn("h-11 max-sm:fixed max-sm:right-4 max-sm:bottom-[max(env(safe-area-inset-bottom),24px)] max-sm:z-20 max-sm:h-14 max-sm:px-6 max-sm:text-base max-sm:shadow-(--shadow-float)", path === "/me/clinical" && "max-sm:hidden")} onClick={() => show({ kind: "booking", own: true })}><Plus data-icon="inline-start" />Book</Button>
      </nav>
      {children}
    </div>
  );
}
