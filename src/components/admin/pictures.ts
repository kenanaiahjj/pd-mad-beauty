import type { Kind, ProductImageName } from "@/lib/demo/types";

type Set = Partial<Record<ProductImageName, string>>;
/** Pictures that suit our own types. The first is the one a service gets when nobody chooses. */
const PICTURES: Record<Kind, Set> = {
  lashes: { lashes: "Natural lashes", wispy: "Wispy lashes", wand: "Lash wand", tweezers: "Tweezers", dropper: "Dropper bottle" },
  nails: { polish: "Nail polish", tips: "Nail tips", trio: "Three polishes", pedi: "Polish and file", dropper: "Dropper bottle" },
  brows: { brow: "Brow pencil", pot: "Tint pot", wand: "Brow wand", tweezers: "Tweezers" },
  drip: { vial: "Vial", citrus: "Vial with orange", ampoules: "Ampoules" },
};
export const picturesFor = (kind: Kind): Set => PICTURES[kind] ?? { orb: "Glass orb", dropper: "Dropper bottle", pot: "Small pot", tweezers: "Tweezers" };
export const LOUNGE_PICTURES: Set = { polish: "Nail polish", lashes: "Natural lashes", vial: "Vial", brow: "Brow pencil", orb: "Glass orb", dropper: "Dropper bottle" };
