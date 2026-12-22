"use client";

import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Glide } from "@/components/fluid/glide";
import { cn } from "@/lib/utils";

type Option = { value: string; label: string };
type Props = { label: string; options: Option[]; className?: string } & (
  | { multiple?: false; value: string; onChange: (value: string) => void }
  | { multiple: true; value: string[]; onChange: (value: string[]) => void }
);

/** A few options side by side. With one choice, the pink pill slides to the option you pick. */
export function Choices(props: Props) {
  const { label, options, className } = props;
  const chosen = props.multiple ? props.value : [props.value];
  return (
    <Glide axis="xy" radius="rounded-full" className={cn("w-fit", className)} marked={props.multiple ? undefined : options.findIndex((o) => o.value === props.value)} markClassName="bg-primary">
      <ToggleGroup aria-label={label} multiple={!!props.multiple} value={chosen} onValueChange={(v) => (props.multiple ? props.onChange(v) : v[0] && props.onChange(v[0]))} className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <Toggle
            key={o.value}
            value={o.value}
            data-glide
            className={cn(
              "h-11 min-w-11 cursor-pointer rounded-full border border-border px-4 text-[15px] whitespace-nowrap outline-none transition-[color,background-color,border-color,scale] duration-100 active:scale-[0.97] focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-transparent aria-pressed:text-primary-foreground",
              props.multiple && "aria-pressed:bg-primary",
            )}
          >
            {o.label}
          </Toggle>
        ))}
      </ToggleGroup>
    </Glide>
  );
}
