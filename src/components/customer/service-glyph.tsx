import { useId } from "react";
import type { ProductImageName } from "@/lib/demo/types";

/** Each is drawn whole on a 32px square, in one weight. */
const GLYPHS = {
  bottle: <><path d="M12 14V6.2A1.7 1.7 0 0 1 13.7 4.5h4.6A1.7 1.7 0 0 1 20 6.2V14Z" /><rect x="6.5" y="14" width="19" height="14" rx="4.5" /></>,
  lash: <path d="M4 11c3 5.5 7.5 8 12 8s9-2.5 12-8M7.5 15.5l-3.3 4M12 18.3l-1.7 5M20 18.3l1.7 5M24.5 15.5l3.3 4M16 19v5.5" />,
  brow: <><path d="M4 14.5C9.5 6 20 4.5 28 11c-8-2.5-15.5-1.5-21.5 5.2A1.5 1.5 0 0 1 4 14.5Z" /><path d="M6.5 24.5c5-6 14-6 19 0" /></>,
  wand: <g transform="rotate(38 16 16)"><rect x="12.5" y="17.5" width="7" height="12" rx="2.5" /><path d="M16 17.5V3M12.5 5h7M12 8.5h8M12.5 12h7" /></g>,
  drop: <><path d="M16 3.5c5.3 6 8.7 10.2 8.7 15a8.7 8.7 0 0 1-17.4 0c0-4.8 3.4-9 8.7-15Z" /><path d="M12.3 19.5a4 4 0 0 0 3.7 3.8" /></>,
  pot: <><rect x="6" y="6" width="20" height="6.5" rx="2.5" /><path d="M8.5 12.5V22a4.5 4.5 0 0 0 4.5 4.5h6a4.5 4.5 0 0 0 4.5-4.5v-9.5" /></>,
  star: <path d="M16 3.5c1.3 8 4.5 11.2 12.5 12.5-8 1.3-11.2 4.5-12.5 12.5C14.7 20.5 11.5 17.3 3.5 16 11.5 14.7 14.7 11.5 16 3.5Z" />,
};

const FOR: Record<ProductImageName, keyof typeof GLYPHS> = {
  polish: "bottle", trio: "bottle", duo: "bottle", pedi: "bottle", tips: "bottle",
  lashes: "lash", wispy: "lash", wand: "wand", brow: "brow", tweezers: "star",
  vial: "drop", ampoules: "drop", citrus: "drop", dropper: "drop", pot: "pot", orb: "star",
};

/** The picture a manager chose, as a line of light on the banner's card, with leaves pressed in at the edges. */
export function ServiceGlyph({ name }: { name: ProductImageName }) {
  const id = useId();
  const glyph = GLYPHS[FOR[name]];
  return (
    <svg viewBox="0 0 96 68" fill="none" aria-hidden="true" className="absolute inset-0 size-full">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="16" y1="2" x2="16" y2="30">
          <stop stopColor="#ffb3ca" /><stop offset="1" stopColor="#fff4f7" />
        </linearGradient>
        {/* One leaf, used for both sprigs */}
        <path id={`${id}l`} d="M0 0C-4.5-3.5-5-9 0-14 5-9 4.5-3.5 0 0Z" />
      </defs>
      <g fill="#ffd9e4" opacity="0.2">
        <g transform="translate(3 58) rotate(32)">
          <path d="M-.5 0h1v-38h-1Z" />
          {[-6, -17, -28].map((y) => <g key={y} transform={`translate(0 ${y})`}><use href={`#${id}l`} transform="rotate(-58)" /><use href={`#${id}l`} transform="rotate(58)" /></g>)}
          <use href={`#${id}l`} transform="translate(0 -37)" />
        </g>
        <g transform="translate(92 62) scale(1.35)">{[-72, -36, 0, 36, 72].map((r) => <use key={r} href={`#${id}l`} transform={`rotate(${r})`} />)}</g>
      </g>
      <g transform="translate(30 16) scale(1.125)" strokeLinecap="round" strokeLinejoin="round" className="drop-shadow-[0_0_5px_rgb(255_190_210/0.55)]">
        <g stroke={`url(#${id})`} strokeWidth="2.6">{glyph}</g>
        {/* A softer core, so the line reads as a glass tube */}
        <g stroke="#f77ba1" strokeOpacity="0.45" strokeWidth="0.9">{glyph}</g>
      </g>
    </svg>
  );
}
