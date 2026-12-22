"use client";

import { CalendarDays, House, NotebookText, CreditCard } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useLang } from "./use-me";

const tabs = [
  { href: "/", label: "Home", fil: "Home", icon: House },
  { href: "/book", label: "Book", fil: "Mag-book", icon: CalendarDays },
  { href: "/visits", label: "Visits", fil: "Mga visit", icon: NotebookText },
  { href: "/wallet", label: "Wallet", fil: "Wallet", icon: CreditCard },
] as const;

/** The open tab: the same icon, solid, with its details cut out in white. */
const solid = {
  "/": <><path d="M3 10.6a2 2 0 0 1 .7-1.5l7-6a2 2 0 0 1 2.6 0l7 6a2 2 0 0 1 .7 1.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" /><path className="cut" d="M12 21v-5" /></>,
  "/book": <><path className="line" d="M8 2.5V6M16 2.5V6" /><rect x="3" y="4" width="18" height="18" rx="3" /><path className="cut" d="M7 10h10M8 14.5h.01M12 14.5h.01M16 14.5h.01M8 18h.01M12 18h.01" /></>,
  "/visits": <><path className="line" d="M2.5 6H6M2.5 10H6M2.5 14H6M2.5 18H6" /><rect x="4" y="2" width="16" height="20" rx="3" /><path className="cut" d="M9.5 8h6M9.5 12h6M9.5 16h4" /></>,
  "/wallet": <><rect x="2" y="5" width="20" height="14" rx="3" /><path className="cut" d="M2 10h20M6 15h3" /></>,
};

export function TabBar() {
  const pathname = usePathname();
  const { t } = useLang();
  return (
    <nav
      aria-label="Main"
      className="fixed bottom-0 left-1/2 z-10 grid w-full max-w-[430px] -translate-x-1/2 grid-cols-4 bg-linear-to-t from-background from-60% to-transparent px-3 pt-8 pb-[max(env(safe-area-inset-bottom),14px)]"
    >
      {tabs.map(({ href, label, fil, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-12 flex-col items-center gap-1 text-xs transition-[scale] duration-150 active:scale-[0.97]",
              active ? "font-medium text-foreground" : "text-muted-foreground",
            )}
          >
            {active ? (
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-7 fill-primary [&_.cut]:fill-none [&_.cut]:stroke-white [&_.line]:fill-none [&_.line]:stroke-primary" strokeWidth={1.7} strokeLinecap="round">{solid[href]}</svg>
            ) : (
              <Icon strokeWidth={1.5} className="size-7 text-foreground" />
            )}
            {t(label, fil)}
          </Link>
        );
      })}
    </nav>
  );
}
