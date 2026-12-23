"use client";

import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useDemo } from "@/lib/demo/store";
import type { Health } from "@/lib/demo/types";
import { Panel } from "./screen";
import { useLang } from "./use-me";
import { Dock } from "./dock";

export function HealthForm({ onSend, button, given }: { onSend: (health: Health) => void; button: string; /** Answers from earlier in this booking. */ given?: Health | null }) {
  const { t } = useLang();
  const { questions, version } = useDemo().state.healthForm;
  const [answers, setAnswers] = useState<Record<string, boolean>>(given?.answers ?? {});
  const [medicines, setMedicines] = useState(given?.medicines ?? "");
  const [consent, setConsent] = useState(given?.consent ?? false);
  const ready = consent && questions.every(({ id }) => id in answers);
  return (
    <>
      <div className="flex flex-col gap-2">
      <Panel className="flex flex-col gap-5">
        {questions.map(({ id, en, fil }) => (
          <div key={id} className="flex items-center justify-between gap-4">
            <p id={`q-${id}`}>{t(en, fil)}</p>
            <ToggleGroup
              aria-labelledby={`q-${id}`}
              variant="slot"
              spacing={1}
              value={id in answers ? [answers[id] ? "yes" : "no"] : []}
              onValueChange={(v) => v[0] && setAnswers({ ...answers, [id]: v[0] === "yes" })}
            >
              <ToggleGroupItem value="yes">{t("Yes", "Oo")}</ToggleGroupItem>
              <ToggleGroupItem value="no">{t("No", "Hindi")}</ToggleGroupItem>
            </ToggleGroup>
          </div>
        ))}
      </Panel>
      <Panel className="flex flex-col gap-6">
        <Field>
          <FieldLabel htmlFor="medicines">{t("Medicines (optional)", "Mga gamot (opsyonal)")}</FieldLabel>
          <Textarea id="medicines" value={medicines} onChange={(e) => setMedicines(e.target.value)} />
        </Field>
        <label className="flex cursor-pointer items-start gap-3">
          <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} />
          <span>{t("I agree to share this with the nurse and doctor only.", "Pumapayag akong ibahagi ito sa nurse at doktor lang.")}</span>
        </label>
      </Panel>
      </div>
      <Dock>
        <Button size="cta" disabled={!ready} onClick={() => onSend({ answers, medicines: medicines.trim(), consent, asked: questions, version })}>
          {button}
        </Button>
      </Dock>
    </>
  );
}
