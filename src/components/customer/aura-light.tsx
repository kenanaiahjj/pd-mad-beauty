import { cn } from "@/lib/utils";

/** The light inside an `aura` card. It moves very slowly; `still` is for staff pages. */
export function AuraLight({ still = false }: { still?: boolean }) {
  return (
    <span aria-hidden="true" className={cn("aura-light", !still && "aura-alive")}>
      <span className="aura-glow" />
      <span className="aura-beams" />
      <span className="aura-dust" />
    </span>
  );
}
