import { Choices } from "@/components/fluid/choices";
import { TextField } from "@/components/text-field";
import { Field, FieldTitle } from "@/components/ui/field";
import { fromInput, toInput, WEEKDAYS } from "@/lib/demo/time";

/** Weekdays whose times differ from the usual ones. Picking a day adds its own row, filled with the usual times. */
export function OtherDays<K extends string>({ label, off, usual, value, fields, onChange }: {
  label: string;
  /** Weekdays that are off, so they can't have times. */
  off: number[];
  usual: Record<K, number>;
  value: Record<number, Record<K, number>>;
  fields: [K, string][];
  onChange: (value: Record<number, Record<K, number>>) => void;
}) {
  const days = [0, 1, 2, 3, 4, 5, 6].filter((d) => !off.includes(d));
  const chosen = days.filter((d) => value[d]);
  return (
    <Field>
      <FieldTitle>{label}</FieldTitle>
      <Choices
        week
        multiple
        label={label}
        value={chosen.map(String)}
        onChange={(v) => onChange(Object.fromEntries(v.map((d) => [d, value[Number(d)] ?? Object.fromEntries(fields.map(([k]) => [k, usual[k]]))])) as typeof value)}
        options={days.map((d) => ({ value: String(d), label: WEEKDAYS[d] }))}
      />
      {chosen.map((d) => (
        <fieldset key={d} className="mt-2 rounded-2xl bg-muted p-4">
          <legend className="sr-only">{WEEKDAYS[d]}</legend>
          <p aria-hidden="true" className="pb-3 font-medium">{WEEKDAYS[d]}</p>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-3">
            {fields.map(([k, name]) => (
              <TextField key={k} label={name} type="time" step="300" required value={toInput(value[d][k])} onChange={(v) => v && onChange({ ...value, [d]: { ...value[d], [k]: fromInput(v) } })} />
            ))}
          </div>
        </fieldset>
      ))}
    </Field>
  );
}
