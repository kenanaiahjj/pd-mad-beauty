import type { StaticImageData } from "next/image";
import asia from "@/assets/brand/lounges/asia.webp";
import mija from "@/assets/brand/lounges/mija.webp";
import nest from "@/assets/brand/lounges/nest.webp";
import nestSmall from "@/assets/brand/lounges/nest-small.webp";
import type { Lounge, LoungeMarkName } from "@/lib/demo/types";
import { cn } from "@/lib/utils";

/** Each shape reads as a different size at the same width, so each has its own: rem on a page, share of the tile in a seal. */
const marks: Record<LoungeMarkName, { src: StaticImageData; /** Fewer, heavier lines, for a seal. */ small?: StaticImageData; plain: number; seal: number }> = {
  mija: { src: mija, plain: 3.75, seal: 76 },
  asia: { src: asia, plain: 2.25, seal: 54 },
  nest: { src: nest, small: nestSmall, plain: 1.625, seal: 46 },
};

/**
 * A lounge's own mark. Decorative: the lounge's name always sits next to it.
 * Our redrawn marks take the text colour around them. A logo uploaded in Settings is shown as it is, and replaces the mark.
 * `seal` sets it on a small tile of dark glass; size the tile with `className`.
 */
export function LoungeMark({ lounge, seal = false, className }: { lounge: Pick<Lounge, "logo" | "mark">; seal?: boolean; className?: string }) {
  const mark = lounge.mark && marks[lounge.mark];
  if (lounge.logo) {
    // eslint-disable-next-line @next/next/no-img-element -- lounge logos are uploaded by the manager
    const img = <img src={lounge.logo} alt="" className={seal ? "size-full object-contain" : cn("h-9 max-w-full self-start object-contain object-left", className)} />;
    return seal ? <span className={cn("block size-12 shrink-0 overflow-hidden rounded-[28%] border bg-white p-1.5", className)}>{img}</span> : img;
  }
  if (!mark) return null;
  const src = (seal && mark.small) || mark.src;
  const shape = (
    <span
      aria-hidden="true"
      className={cn("block shrink-0 bg-current", !seal && className)}
      style={{ width: seal ? `${mark.seal}%` : `${mark.plain}rem`, aspectRatio: `${src.width} / ${src.height}`, mask: `url("${src.src}") center / contain no-repeat` }}
    />
  );
  if (!seal) return shape;
  return (
    <span aria-hidden="true" className={cn("aura grid size-12 shrink-0 place-items-center rounded-[28%] text-[#ffd9e3] [--pool:82%]", className)}>
      <span className="aura-light" />
      {shape}
    </span>
  );
}
