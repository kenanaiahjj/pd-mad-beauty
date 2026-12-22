"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { act } from "@/lib/demo/act";
import { approveHealthForm } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { stamp } from "@/lib/demo/time";
import type { HealthQuestion } from "@/lib/demo/types";

/** The questions customers answer before a drip. Nurses can read them, and only a doctor can change or approve them. */
export function HealthQuestions({ doctor }: { doctor: boolean }) {
  const { state: s } = useDemo();
  const form = s.healthForm;
  const [draft, setDraft] = useState<HealthQuestion[] | null>(null);
  const set = (i: number, change: Partial<HealthQuestion>) => setDraft(draft!.map((q, j) => (i === j ? { ...q, ...change } : q)));
  const same = JSON.stringify(draft) === JSON.stringify(form.questions);
  return (
    <section className="pt-8">
      <h2 className="px-2 pb-3 font-heading text-xl font-medium">Health questions</h2>
      <div className="flex flex-col gap-4 rounded-[28px] bg-card p-5 shadow-(--shadow-card)">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={form.approvedAt ? "ok" : "warn"}>{form.approvedAt ? "Approved" : "Draft, not approved by a doctor"}</Badge>
          <span className="text-sm text-muted-foreground">Version {form.version}{form.approvedAt > 0 && `, ${form.approvedBy}, ${stamp(form.approvedAt)}`}</span>
        </div>
        <ol className="flex list-decimal flex-col gap-2 pl-5">{form.questions.map((q) => <li key={q.id}>{q.en}<span lang="fil" className="block text-sm text-muted-foreground">{q.fil}</span></li>)}</ol>
        {doctor ? (
          <Button variant="outline" className="self-start" onClick={() => setDraft(form.questions)}>{form.approvedAt ? "Change the questions" : "Review and approve"}</Button>
        ) : (
          <p className="text-sm text-muted-foreground">Only a doctor can change or approve these.</p>
        )}
      </div>
      <Dialog open={!!draft} onOpenChange={(open) => !open && setDraft(null)} disablePointerDismissal>
        {draft && (
          <DialogContent className="max-h-[90dvh] overflow-y-auto">
            <DialogHeader><DialogTitle>Health questions</DialogTitle><DialogDescription>New customers get these as soon as you approve. Answers already given keep the questions they were asked.</DialogDescription></DialogHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (act((st, now) => approveHealthForm(st, now, st.staffId, draft), "Approved. Customers get these questions now.").ok) setDraft(null);
              }}
            >
              <FieldGroup>
                {draft.map((q, i) => (
                  <fieldset key={i} className="flex flex-col gap-3 rounded-[24px] bg-muted p-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium">Question {i + 1}</span>
                      {draft.length > 1 && <Button type="button" variant="ghost" size="sm" aria-label={`Remove question ${i + 1}`} onClick={() => setDraft(draft.filter((_, j) => j !== i))}>Remove</Button>}
                    </div>
                    <TextField label="English" required value={q.en} onChange={(en) => set(i, { en })} />
                    <TextField label="Filipino" required value={q.fil} onChange={(fil) => set(i, { fil })} />
                  </fieldset>
                ))}
                <Button type="button" variant="outline" className="self-start" onClick={() => setDraft([...draft, { id: "", en: "", fil: "" }])}><Plus data-icon="inline-start" />Add a question</Button>
                <p className="text-sm text-muted-foreground">Write each question so that “Yes” is the answer to look at.</p>
                <Button size="cta" type="submit" disabled={same && form.approvedAt > 0}>{same ? "Approve these questions" : "Approve and use"}</Button>
              </FieldGroup>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}
