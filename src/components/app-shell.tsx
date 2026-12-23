"use client";

import { MotionConfig } from "motion/react";
import { Glide } from "@/components/fluid/glide";
import { Logo } from "@/components/logo";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { PanelProvider, usePanels, type Panel } from "@/components/panels";
import { QuickFind } from "@/components/quick-find";
import { toast } from "sonner";
import { resetDemo } from "@/lib/demo/store";
import { cn } from "@/lib/utils";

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
    <SidebarMenu className="gap-1 menu:gap-0.5">
      {items.map(({ href, panel, label, icon: Icon, count }) => (
        <SidebarMenuItem key={label} data-glide>
          <SidebarMenuButton className="menu:pointer-fine:h-10 hover:bg-transparent active:bg-transparent data-active:bg-transparent data-active:shadow-none" isActive={path === href} aria-current={path === href ? "page" : undefined} render={href ? <Link href={href} onClick={() => setOpenMobile(false)} /> : <button type="button" onClick={() => { setOpenMobile(false); show(panel!); }} />}>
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

/** The menu as icons, from tablets up to where the full menu leaves enough room for the widest tables. Its top button opens the full menu. */
function Rail({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const { isMobile, openMobile } = useSidebar();
  const { show } = usePanels();
  return (
    <div className="no-scrollbar sticky top-0 hidden h-dvh w-[calc(5.75rem+env(safe-area-inset-left))] shrink-0 flex-col items-center gap-1 overflow-y-auto pt-8 pb-6 [@media(max-height:820px)]:pb-2 pl-[env(safe-area-inset-left)] md:flex menu:hidden">
      <SidebarTrigger variant="outline" className="mb-3 shrink-0" />
      {/* One at a time, so the shortcut opens one window */}
      {isMobile && !openMobile ? <QuickFind compact items={items} onGo={() => {}} className="shrink-0" /> : <span className="size-11 shrink-0" />}
      <nav aria-label="Pages">
        <ul className="flex flex-col gap-1 [@media(max-height:820px)]:gap-0.5">
          {items.map(({ href, panel, label, icon: Icon, count }) => {
            const active = path === href;
            const props = {
              "aria-label": count ? `${label}, ${count}` : label,
              className: buttonVariants({ variant: "ghost", className: cn("relative h-auto min-h-14 w-21 flex-col gap-1 rounded-2xl px-1 py-2 [@media(max-height:820px)]:min-h-12 [@media(max-height:820px)]:gap-0.5 [@media(max-height:820px)]:py-1 text-[11.5px] leading-tight whitespace-normal [&_svg]:size-5.5!", active && "bg-card text-primary shadow-(--shadow-soft) hover:bg-card") }),
              children: <><Icon strokeWidth={1.6} /><span className="text-center">{label}</span>{!!count && <span aria-hidden className="absolute top-1.5 right-6 size-2 rounded-full bg-primary ring-2 ring-background" />}</>,
            };
            return (
              <li key={label}>
                {href ? <Link href={href} aria-current={active ? "page" : undefined} {...props} /> : <button type="button" onClick={() => show(panel!)} {...props} />}
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

/** Side menu for the reception and manager views. */
export function AppShell({ items, children }: { items: NavItem[]; children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
    <PanelProvider>
    <SidebarProvider>
      <Sidebar className="border-none!">
        <SidebarHeader className="px-6 pt-7 pb-4 text-primary"><Logo className="w-24" /></SidebarHeader>
        <SidebarContent>
          <SidebarGroup className="gap-3 px-3">
            <Find items={items} />
            <Nav items={items} />
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="gap-1 px-6 pb-6 text-sm text-muted-foreground">
          <p>Preview with sample data. Switch view:</p>
          <nav aria-label="Views" className="flex flex-wrap gap-x-3">
            {VIEWS.map((v) => <Link key={v.href} href={v.href} className="py-3 underline menu:py-1.5 underline-offset-4">{v.label}</Link>)}
          </nav>
          <Button variant="outline" onClick={() => { const undo = resetDemo(); toast.success("Sample data reset", { action: { label: "Undo", onClick: undo } }); }} className="mt-2">Reset sample data</Button>
        </SidebarFooter>
      </Sidebar>
      <Rail items={items} />
      <SidebarInset className="min-w-0 bg-transparent py-(--gutter) pr-[max(var(--gutter),env(safe-area-inset-right))] pl-[max(var(--gutter),env(safe-area-inset-left))] [--gutter:clamp(0.75rem,0.4565rem+1.3043vw,1.5rem)] md:pl-2 menu:pl-3">{children}</SidebarInset>
    </SidebarProvider>
    </PanelProvider>
    </MotionConfig>
  );
}

export function PageTitle({ title, accent, note, children }: { title: string; accent?: string; note?: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-4 pt-3 pr-3 pb-6 md:gap-x-4 md:pl-3">
      <SidebarTrigger variant="outline" className="self-start md:hidden" />
      <div className="min-w-0 grow basis-32 max-md:pt-1.5">
        <h1 className="display text-[clamp(1.625rem,1.4783rem+0.6522vw,2rem)]">{title} {accent}</h1>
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
