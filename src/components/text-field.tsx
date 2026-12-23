"use client";

import { Search } from "lucide-react";
import { useId } from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { DateInput } from "@/components/date-input";
import { Input } from "@/components/ui/input";
import { useProblem } from "@/components/use-problem";
import { cn } from "@/lib/utils";

type Props = Omit<React.ComponentProps<typeof Input>, "onChange" | "value"> & {
  label: string;
  hint?: string;
  error?: string;
  /** For a toolbar: a shorter white field. The label is only read aloud, so give it a placeholder. */
  compact?: boolean;
  lang?: "en" | "fil";
  value: string | number;
  onChange: (value: string) => void;
};

export function TextField({ label, hint, error: given, compact, lang, onChange, value, type, className, ...props }: Props) {
  const id = useId();
  const [problem, onInvalid] = useProblem(value, lang);
  const error = given || problem;
  const field = {
    id,
    className: compact ? cn("h-11 rounded-full bg-card px-4 text-[15px] pointer-coarse:text-base", type === "search" && "pl-10") : undefined,
    "aria-invalid": !!error || undefined,
    "aria-describedby": hint || error ? `${id}-note` : undefined,
    onInvalid,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value),
  };
  return (
    <Field data-invalid={!!error || undefined} className={className}>
      <FieldLabel htmlFor={id} className={compact ? "sr-only" : undefined}>{label}</FieldLabel>
      {type === "date" ? <DateInput lang={lang} value={String(value)} {...field} {...props} /> : compact && type === "search" ? (
        <span className="relative block">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type={type} value={value} {...field} {...props} />
        </span>
      ) : <Input type={type} value={value} {...field} {...props} />}
      {error ? <FieldError id={`${id}-note`}>{error}</FieldError> : hint && <FieldDescription id={`${id}-note`}>{hint}</FieldDescription>}
    </Field>
  );
}
