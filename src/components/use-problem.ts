import { useState } from "react";

type Lang = "en" | "fil";

function describe({ validity: v, type, min, max, validationMessage }: HTMLInputElement, lang: Lang) {
  const t = (en: string, fil: string) => (lang === "fil" ? fil : en);
  const date = type === "date";
  if (v.badInput) return date ? t("Enter the full date.", "Ilagay ang buong petsa.") : t("Enter a number.", "Maglagay ng numero.");
  if (v.valueMissing) return t("Fill this in.", "Punan ito.");
  if (v.typeMismatch) return t("Enter a full email, like name@email.com.", "Ilagay ang buong email, gaya ng name@email.com.");
  if (v.rangeUnderflow) return date ? t("Choose a later date.", "Pumili ng mas huling petsa.") : t(`Enter ${min} or more.`, `Maglagay ng ${min} o higit pa.`);
  if (v.rangeOverflow) return date ? t("Choose an earlier date.", "Pumili ng mas maagang petsa.") : t(`Enter ${max} or less.`, `Maglagay ng ${max} o mas mababa.`);
  return validationMessage;
}

/** What the browser finds wrong with a field, to show under it instead of in the browser's own pop-up. Goes once the value changes. */
export function useProblem(value: string | number, lang: Lang = "en") {
  const [found, setFound] = useState<{ value: string | number; text: string }>();
  function onInvalid(e: React.InvalidEvent<HTMLInputElement>) {
    e.preventDefault();
    const input = e.currentTarget;
    setFound({ value, text: describe(input, lang) });
    // Stopping the pop-up also stops the browser going to the first wrong field
    const first = [...(input.form?.elements ?? [])].find((el) => el instanceof HTMLInputElement && el.willValidate && !el.validity.valid);
    if (first === input) input.focus();
  }
  return [found?.value === value ? found.text : undefined, onInvalid] as const;
}
