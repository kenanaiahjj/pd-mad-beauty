import { ImagePlus } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { ProductImage } from "@/components/product-image";
import type { Picture, ProductImageName } from "@/lib/demo/types";
import { readPicture } from "@/lib/read-picture";

const tile = "cursor-pointer rounded-lg p-1 transition-shadow duration-150 has-checked:shadow-[inset_0_0_0_2px_var(--primary)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring";
const isOwn = (value: Picture) => value.includes(":");

/** One of our pictures, or the lounge's own photo. */
export function PictureField({ value, options, onChange }: { value: Picture; options: Partial<Record<ProductImageName, string>>; onChange: (value: Picture) => void }) {
  const name = useId();
  // Stays on offer after trying one of ours
  const [own, setOwn] = useState<Picture | "">(isOwn(value) ? value : "");
  async function upload(file?: File) {
    if (!file) return;
    try {
      const picture = await readPicture(file);
      setOwn(picture);
      onChange(picture);
    } catch {
      toast.error("That file isn’t a picture we can open. Try a JPG or PNG.");
    }
  }
  const all: [Picture, string][] = [...(own ? [[own, "Your photo"] as [Picture, string]] : []), ...(Object.entries(options) as [Picture, string][])];
  return (
    <fieldset>
      <legend className="pb-2 text-sm font-medium">Picture</legend>
      <div className="flex flex-wrap gap-2">
        {all.map(([picture, label]) => (
          <label key={label} className={tile}>
            <input type="radio" name={name} className="sr-only" aria-label={label} checked={value === picture} onChange={() => onChange(picture)} />
            <ProductImage name={picture} sizes="56px" className="size-14 rounded-lg" />
          </label>
        ))}
        <label className={tile}>
          <input type="file" accept="image/*" className="sr-only" aria-label={own ? "Change your photo" : "Use your own photo"} onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
          <span className="flex h-14 items-center gap-2 rounded-lg bg-muted px-4 text-[15px] font-medium"><ImagePlus aria-hidden strokeWidth={1.6} className="size-5" />{own ? "Change photo" : "Your photo"}</span>
        </label>
      </div>
    </fieldset>
  );
}
