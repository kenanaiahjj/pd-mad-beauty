"use client";

import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Glide } from "@/components/fluid/glide";
import { cn } from "@/lib/utils";

type Option = { value: string; label: string };
type Props = { label: string; options: Option[]; className?: string; /** Changes what the page shows, not a saved choice: a white pill sliding in a grey track. */ view?: boolean; /** Weekdays, on an even grid so none is left alone on a second line. */ week?: boolean } & (
  | { multiple?: false; value: string; onChange: (value: string) => void }
  | { multiple: true; value: string[]; onChange: (value: string[]) => void }
);

/** A few options side by side. With one choice, the outline slides to the option you pick. */
export function Choices(props: Props) {
  const { label, options, className, view, week } = props;
  const chosen = props.multiple ? props.value : [props.value];
  return (
    <Glide axis="xy" radius="rounded-full" className={cn(week ? "@container w-full" : "w-fit", view && "rounded-full bg-fill-strong p-1 [--muted-foreground:var(--foreground)]", className)} marked={props.multiple ? undefined : options.findIndex((o) => o.value === props.value)} markClassName={view ? "bg-card shadow-(--shadow-soft)" : "bg-accent ring-1 ring-primary ring-inset"}>
      <ToggleGroup aria-label={label} multiple={!!props.multiple} value={chosen} onValueChange={(v) => (props.multiple ? props.onChange(v) : v[0] && props.onChange(v[0]))} className={cn("flex", !view && "flex-wrap gap-1.5", week && "grid grid-cols-4 @sm:grid-cols-7")}>
        {options.map((o) => (
          <Toggle
            key={o.value}
            value={o.value}
            data-glide
            className={cn(
              "h-11 min-w-11 cursor-pointer rounded-full border border-transparent bg-(--quiet) px-4 text-[15px] whitespace-nowrap outline-none transition-[color,background-color,border-color,scale] duration-100 active:scale-[0.97] aria-pressed:bg-transparent aria-pressed:font-medium aria-pressed:text-accent-foreground",
              week && "px-0",
              view && "h-9 bg-transparent text-muted-foreground aria-pressed:text-foreground",
              props.multiple && "aria-pressed:border-primary aria-pressed:bg-accent",
            )}
          >
            {o.label}
          </Toggle>
        ))}
      </ToggleGroup>
    </Glide>
  );
}
