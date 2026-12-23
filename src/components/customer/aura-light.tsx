import { cn } from "@/lib/utils";

/** Left %, top %, strength, size in px, seconds between glints. No two share a rhythm, so they never pulse together. */
const DUST = [
  [12, 30, 0.5, 1.8, 6.1], [22, 12, 0.35, 1.6, 8.3], [34, 38, 0.4, 1.8, 7.2], [44, 14, 0.55, 2, 5.3],
  [53, 48, 0.3, 1.6, 9.1], [61, 27, 0.6, 2.2, 6.7], [72, 58, 0.5, 1.8, 7.9], [80, 40, 0.7, 2.4, 5.7],
  [88, 62, 0.45, 1.8, 8.8], [94, 36, 0.5, 1.8, 6.4], [27, 60, 0.3, 1.6, 9.7], [66, 72, 0.4, 1.8, 7.5],
].map(([l, t, o, d, every], i) => ({ "--l": `${l}%`, "--t": `${t}%`, "--o": o, "--d": `${d}px`, "--every": `${every}s`, "--from": `${-((i * 2.3) % every).toFixed(1)}s` }) as React.CSSProperties);

/** The light inside an `aura` card. It moves very slowly and its dust twinkles; `still` is for staff pages. */
export function AuraLight({ still = false }: { still?: boolean }) {
  return (
    <span aria-hidden="true" className={cn("aura-light", !still && "aura-alive")}>
      <span className="aura-glow" />
      <span className="aura-beams" />
      <span className="aura-dust">{DUST.map((style, i) => <span key={i} style={style} />)}</span>
    </span>
  );
}
