import { useId } from "react";
import { cn } from "@/lib/utils";

const DOTS = Array.from({ length: 64 }, (_, i) => {
  const a = i * 2.39996;
  const r = 29 + ((i * 7) % 10);
  // Rounded, so the server and the browser draw the same thing
  return { x: +(50 + Math.cos(a) * r).toFixed(1), y: +(50 + Math.sin(a) * r).toFixed(1), r: +(0.55 + ((i * 5) % 4) * 0.4).toFixed(2) };
});

/** One spark for every visit, evenly spaced while they can be counted and scattered after that. */
const sparksFor = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const few = n <= 10;
    const a = few ? (i / n) * Math.PI * 2 - Math.PI / 2 : i * 2.39996;
    const r = few ? 33 : 28 + ((i * 7) % 11);
    return { x: +(50 + Math.cos(a) * r).toFixed(1), y: +(50 + Math.sin(a) * r).toFixed(1), r: few ? 3.3 : n <= 25 ? 2.2 : 1.4 };
  });

/**
 * A number set in a small block of rose glass: points someone just earned, or a visit milestone. The words beside it say the same.
 * `sparks` gives it that many sparks. `still` stops them turning, for a set of tiles. `locked` is one not reached yet.
 */
export function Gem({ children, className, sparks, still = false, locked = false }: { children: string; className?: string; sparks?: number; still?: boolean; locked?: boolean }) {
  const id = useId();
  const use = (name: string) => `url(#${id}${name})`;
  return (
    <span aria-hidden="true" className={cn("relative grid rotate-6 place-items-center text-white @container", locked ? "opacity-50 grayscale" : "drop-shadow-[0_8px_10px_rgb(120_20_62/0.32)]", className)}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id={`${id}rim`} x1="0.1" y1="0" x2="0.85" y2="1">
            <stop offset="0" stopColor="#ffb3c8" />
            <stop offset="0.3" stopColor="#f04a86" />
            <stop offset="0.62" stopColor="#b01c5c" />
            <stop offset="0.85" stopColor="#ff5f97" />
            <stop offset="1" stopColor="#ffc2a8" />
          </linearGradient>
          <linearGradient id={`${id}dots`} x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0" stopColor="#ffd9c9" />
            <stop offset="1" stopColor="#ff6ba0" />
          </linearGradient>
          <linearGradient id={`${id}deepfill`} x1="0.2" y1="0" x2="0.7" y2="1">
            <stop offset="0" stopColor="#1f050e" />
            <stop offset="0.45" stopColor="#36091c" />
            <stop offset="1" stopColor="#8a1c50" />
          </linearGradient>
          <filter id={`${id}deep`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5.5" /></filter>
          <filter id={`${id}soft`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2" /></filter>
          <filter id={`${id}wet`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="0.5" /></filter>
          <clipPath id={`${id}shape`}><rect x="1" y="1" width="98" height="98" rx="30" /></clipPath>
        </defs>
        <g clipPath={use("shape")}>
          <rect width="100" height="100" fill={use("rim")} />
          <rect x="15" y="15" width="70" height="70" rx="22" fill={use("deepfill")} filter={use("deep")} />
          <rect x="22" y="22" width="56" height="56" rx="20" fill={use("deepfill")} opacity="0.8" filter={use("deep")} />
          <g fill={use("dots")} className={still ? undefined : "orbit"}>{(sparks ? sparksFor(sparks) : DOTS).map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} opacity={sparks && sparks <= 10 ? 1 : 0.55 + (i % 3) * 0.22} />)}</g>
          {/* The thickness of the glass, then wet highlights where the light lands */}
          <rect x="3.5" y="3.5" width="93" height="93" rx="27.5" fill="none" stroke="#fff" strokeOpacity="0.32" strokeWidth="4" filter={use("soft")} />
          <path d="M6.5 44V31C6.5 17 17 6.5 31 6.5H52" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" filter={use("wet")} />
          <path d="M11.5 38C11.5 24 18 15 30 12" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="4" strokeLinecap="round" filter={use("soft")} />
          <path d="M94 62V70C94 83 84 94 70 94H58" fill="none" stroke="#ffe3ea" strokeOpacity="0.85" strokeWidth="1.8" strokeLinecap="round" filter={use("wet")} />
        </g>
        <rect x="1.4" y="1.4" width="97.2" height="97.2" rx="29.6" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="0.8" />
      </svg>
      <span className={cn("relative font-heading leading-none font-medium tracking-[-0.03em] tabular-nums", children.length > 4 ? "text-[17cqw]" : children.length > 3 ? "text-[21cqw]" : "text-[26cqw]")}>{children}</span>
    </span>
  );
}
