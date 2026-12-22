"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type Turn, useStepIn } from "./motion";

/** A page with a back button and one large heading. Sections sit below it. */
export function Screen({
  back,
  backLabel,
  title,
  accent,
  className,
  step = "",
  turn,
  children,
}: {
  back?: string | (() => void);
  backLabel: string;
  title: string;
  accent?: string;
  className?: string;
  /** For flows: which step this is, and which way the customer moved to reach it. */
  step?: string;
  turn?: Turn;
  children: React.ReactNode;
}) {
  const page = useStepIn<HTMLElement>(step, turn);
  return (
    <main ref={page} className={cn("min-h-dvh pt-[max(env(safe-area-inset-top),16px)] pb-44", className)}>
      <div data-still className="px-4">
        {typeof back === "string" ? (
          <Link href={back} aria-label={backLabel} className={buttonVariants({ variant: "outline", size: "icon" })}>
            <ArrowLeft strokeWidth={1.7} />
          </Link>
        ) : (
          back && (
            <Button variant="outline" size="icon" aria-label={backLabel} onClick={back}>
              <ArrowLeft strokeWidth={1.7} />
            </Button>
          )
        )}
      </div>
      <h1 className="display px-5 pt-7 pb-6">
        {title} {accent}
      </h1>
      {children}
    </main>
  );
}

/** A white section, 16px in from the screen edge like everything else. Stack them with gap-2. */
export function Panel({ className, ...props }: React.ComponentProps<"section">) {
  return <section className={cn("mx-4 rounded-(--radius-section) bg-card px-5 py-6", className)} {...props} />;
}

/** One fact: what it is on the left, the value on the right. Use this before writing a sentence. */
export function Line({ label, detail, children, className }: { label: React.ReactNode; detail?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-baseline justify-between gap-4", className)}>
      <span className="min-w-0">
        {label}
        {detail && <span className="block text-sm font-normal text-muted-foreground tabular-nums">{detail}</span>}
      </span>
      <span className="inline-block shrink-0 text-right tabular-nums first-letter:uppercase">{children}</span>
    </p>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="title pb-4">{children}</h2>;
}
