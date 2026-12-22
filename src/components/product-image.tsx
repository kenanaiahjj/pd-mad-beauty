import Image, { type StaticImageData } from "next/image";
import ampoules from "@/assets/products/ampoules.webp";
import brow from "@/assets/products/brow.webp";
import citrus from "@/assets/products/citrus.webp";
import dropper from "@/assets/products/dropper.webp";
import duo from "@/assets/products/duo.webp";
import lashes from "@/assets/products/lashes.webp";
import orb from "@/assets/products/orb.webp";
import pedi from "@/assets/products/pedi.webp";
import polish from "@/assets/products/polish.webp";
import pot from "@/assets/products/pot.webp";
import tips from "@/assets/products/tips.webp";
import trio from "@/assets/products/trio.webp";
import tweezers from "@/assets/products/tweezers.webp";
import vial from "@/assets/products/vial.webp";
import wand from "@/assets/products/wand.webp";
import wispy from "@/assets/products/wispy.webp";
import type { ProductImageName } from "@/lib/demo/types";
import { cn } from "@/lib/utils";

const images: Record<ProductImageName, StaticImageData> = { ampoules, brow, citrus, dropper, duo, lashes, orb, pedi, polish, pot, tips, trio, tweezers, vial, wand, wispy };

/** Decorative: the service name always sits next to it. */
export function ProductImage({
  name,
  sizes,
  className,
  preload,
}: {
  name: ProductImageName;
  sizes: string;
  className?: string;
  preload?: boolean;
}) {
  return (
    <Image
      src={images[name]}
      alt=""
      sizes={sizes}
      placeholder="blur"
      preload={preload}
      className={cn("bg-shell object-cover", className)}
    />
  );
}
