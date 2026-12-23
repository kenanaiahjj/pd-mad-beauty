import { useId } from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type Props = Omit<React.ComponentProps<typeof Input>, "onChange" | "value"> & {
  label: string;
  hint?: string;
  error?: string;
  /** For a toolbar: a shorter white field. The label is only read aloud, so give it a placeholder. */
  compact?: boolean;
  value: string | number;
  onChange: (value: string) => void;
};

export function TextField({ label, hint, error, compact, onChange, className, ...props }: Props) {
  const id = useId();
  return (
    <Field data-invalid={!!error || undefined} className={className}>
      <FieldLabel htmlFor={id} className={compact ? "sr-only" : undefined}>{label}</FieldLabel>
      <Input
        id={id}
        className={compact ? "h-11 rounded-full bg-card px-4 text-[15px]" : undefined}
        aria-invalid={!!error || undefined}
        aria-describedby={hint || error ? `${id}-note` : undefined}
        onChange={(e) => onChange(e.target.value)}
        {...props}
      />
      {error ? <FieldError id={`${id}-note`}>{error}</FieldError> : hint && <FieldDescription id={`${id}-note`}>{hint}</FieldDescription>}
    </Field>
  );
}
