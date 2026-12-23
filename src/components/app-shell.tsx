"use client";

import { MotionConfig } from "motion/react";
import { Glide } from "@/components/fluid/glide";
import { Logo } from "@/components/logo";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { PanelProvider, usePanels, type Panel } from "@/components/panels";
import { QuickFind } from "@/components/quick-find";
import { resetDemo } from "@/lib/demo/store";

/** Goes to a page, or opens a panel over the one you are on. */
export type NavItem = { label: string; icon: LucideIcon; count?: number } & ({ href: string; panel?: undefined } | { panel: Panel; href?: undefined });

const VIEWS = [
  { href: "/desk", label: "Reception" },
  { href: "/me", label: "Staff" },
  { href: "/admin", label: "Manager" },
  { href: "/group", label: "Group admin" },
  { href: "/", label: "Customer app" },
];

function Nav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const { setOpenMobile } = useSidebar();
  const { show } = usePanels();
  return (
    <Glide radius="rounded-full" marked={items.findIndex((i) => i.href === path)} markClassName="bg-card shadow-(--shadow-soft)">
    <SidebarMenu className="gap-1 lg:gap-0.5">
      {items.map(({ href, panel, label, icon: Icon, count }) => (
        <SidebarMenuItem key={label} data-glide>
          <SidebarMenuButton className="hover:bg-transparent active:bg-transparent data-active:bg-transparent data-active:shadow-none" isActive={path === href} aria-current={path === href ? "page" : undefined} render={href ? <Link href={href} onClick={() => setOpenMobile(false)} /> : <button type="button" onClick={() => { setOpenMobile(false); show(panel!); }} />}>
            <Icon strokeWidth={1.6} />
            <span className="grow">{label}</span>
            {!!count && <Badge variant="soft">{count}</Badge>}
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
    </Glide>
  );
}

function Find({ items }: { items: NavItem[] }) {
  const { setOpenMobile } = useSidebar();
  return <QuickFind items={items} onGo={() => setOpenMobile(false)} className="w-full justify-start" />;
}

/** Side menu for the reception and manager views. */
export function AppShell({ items, children }: { items: NavItem[]; children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
    <PanelProvider>
    <SidebarProvider>
      <Sidebar className="border-none!">
        <SidebarHeader className="px-6 pt-7 pb-5 text-primary"><Logo className="w-24" /></SidebarHeader>
        <SidebarContent>
          <SidebarGroup className="gap-3 px-3">
            <Find items={items} />
            <Nav items={items} />
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="gap-1 px-6 pb-6 text-sm text-muted-foreground">
          <p>Preview with sample data. Switch view:</p>
          <nav aria-label="Views" className="flex flex-wrap gap-x-3">
            {VIEWS.map((v) => <Link key={v.href} href={v.href} className="py-3 underline lg:py-1.5 underline-offset-4">{v.label}</Link>)}
          </nav>
          <Button variant="outline" onClick={resetDemo} className="mt-2">Reset sample data</Button>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="min-w-0 bg-transparent p-3 sm:p-6 lg:pl-3">{children}</SidebarInset>
    </SidebarProvider>
    </PanelProvider>
    </MotionConfig>
  );
}

export function PageTitle({ title, accent, note, children }: { title: string; accent?: string; note?: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-4 pt-3 pr-3 pb-6 lg:gap-x-4 lg:pl-3">
      <SidebarTrigger variant="outline" className="self-start lg:hidden" />
      <div className="min-w-0 grow basis-32 max-lg:pt-1.5">
        <h1 className="display max-sm:text-[1.625rem]">{title} {accent}</h1>
        {note && <p className="pt-1 text-muted-foreground">{note}</p>}
      </div>
      {children}
    </header>
  );
}

/** Filters for the page, on the background above the first card. Give the fields inside `compact`. */
export function Toolbar({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-2 pb-4 max-sm:[&>[data-slot=field]:has([type=search])]:col-span-2 sm:flex sm:flex-wrap sm:items-center sm:*:data-[slot=field]:w-48">{children}</div>;
}

export function Nothing({ children }: { children: React.ReactNode }) {
  return <p className="rounded-3xl bg-card px-5 py-8 text-center text-muted-foreground">{children}</p>;
}
