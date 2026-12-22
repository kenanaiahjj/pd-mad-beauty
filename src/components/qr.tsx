import { renderSVG } from "uqr";
import { cn } from "@/lib/utils";

export const memberCode = (customerId: string) => `MAD:${customerId}`;

export function Qr({ value, label, className }: { value: string; label: string; className?: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cn("[&_svg]:size-full", className)}
      // The SVG is made here from a code we generate, not from user text.
      dangerouslySetInnerHTML={{ __html: renderSVG(value, { border: 0, blackColor: "#232021", whiteColor: "#ffffff" }) }}
    />
  );
}
