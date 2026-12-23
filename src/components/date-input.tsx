import { CalendarDays } from "lucide-react";
import { dateWithYear } from "@/lib/demo/time";
import { inputClass } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * The browser's date field, showing "2 Dec 2026" or "Add date" instead of "mm/dd/yyyy" until it is being typed in.
 * Phones have no typing here, only the calendar, so there it always stays.
 * A tap anywhere on it opens the calendar. `text` shows the date another way. `className` styles the field, `frame` the box around it.
 */
export function DateInput({ value, lang = "en", frame, text, className, ...props }: Omit<React.ComponentProps<"input">, "type" | "value"> & { value: string; lang?: "en" | "fil"; frame?: string; text?: string }) {
  return (
    <span className={cn("group/date relative flex min-w-0 items-center", frame)}>
      <input
        type="date"
        value={value}
        className={cn("w-full min-w-0 appearance-none not-focus:text-transparent pointer-coarse:text-transparent [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:size-full [&::-webkit-calendar-picker-indicator]:opacity-0", frame ? "pr-7" : inputClass, className)}
        {...props}
      />
      <span aria-hidden="true" className={cn("pointer-events-none absolute inset-0 flex items-center justify-between gap-2 px-5 pointer-fine:group-focus-within/date:*:first:invisible", frame && "px-0 justify-end")}>
        <span className={cn("truncate", !value && "text-muted-foreground")}>{text ?? (value ? dateWithYear(value, lang) : lang === "fil" ? "Idagdag" : "Add date")}</span>
        <CalendarDays className="size-5 shrink-0 text-muted-foreground" />
      </span>
    </span>
  );
}
