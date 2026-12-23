import { useId } from "react";
import { SearchSelect } from "@/components/fluid/search-select";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/fluid/select";
import { Field, FieldLabel } from "@/components/ui/field";
import { cn } from "@/lib/utils";

// The list treats an empty value as "nothing chosen", so "All lounges" and the like get a stand-in
const NONE = "none";
/** Past this many options, the list gets a search box. */
const LONG = 10;

/** Set compact in a toolbar, when the options say what the list is for. The label is then only read aloud. */
export function SelectField({ label, value, onChange, options, className, compact }: { label: string; value: string; onChange: (value: string) => void; options: { value: string; label: string }[]; className?: string; compact?: boolean }) {
  const id = useId();
  const look = cn("w-full min-w-0 bg-muted", compact ? "h-11 rounded-full bg-card pr-3 pl-4 text-[15px]" : "h-13 rounded-[26px] pr-4 pl-5 text-base");
  return (
    <Field className={cn("min-w-0 [&>div]:min-w-0", className)}>
      <FieldLabel htmlFor={id} className={cn(compact && "sr-only")}>{label}</FieldLabel>
      {options.length > LONG ? <SearchSelect id={id} label={label} value={value} onChange={onChange} options={options} className={look} /> : <Select value={value || NONE} onValueChange={(v) => onChange(v === NONE ? "" : v)}>
        <SelectTrigger id={id} className={look} />
        <SelectContent>
          {options.map((o, i) => <SelectItem key={o.value} index={i} value={o.value || NONE}>{o.label}</SelectItem>)}
        </SelectContent>
      </Select>}
    </Field>
  );
}
