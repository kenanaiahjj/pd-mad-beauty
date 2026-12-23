"use client";

import { useState } from "react";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { act } from "@/lib/demo/act";
import { saveWording, wordsIn } from "@/lib/demo/catalog";
import { messageText, TEXT } from "@/lib/demo/messages";
import { useDemo } from "@/lib/demo/store";
import type { MessageType, MessageWords } from "@/lib/demo/types";

const TYPES = Object.keys(TEXT) as MessageType[];
const SHOWN = 5;
/** Stands in for the real details, so a message reads the way a customer gets it. */
const SAMPLE = { service: "Gel manicure", lounge: "Mija Studio", when: "Thu 24 Dec, 2:00 PM", points: "50", amount: "₱200", code: "123456" };

/** The words in the messages customers get. */
export function Wording() {
  const { state: s } = useDemo();
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<MessageType | null>(null);
  const [draft, setDraft] = useState<MessageWords>(TEXT.welcome);
  const set = (lang: "en" | "fil", change: Partial<MessageWords["en"]>) => setDraft({ ...draft, [lang]: { ...draft[lang], ...change } });
  const filled = messageText({ type: open ?? "welcome", vars: SAMPLE }, "en", open ? { [open]: draft } : {});
  return (
    <Card className="gap-3">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle>What the messages say</CardTitle>
        <Button variant="ghost" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${TYPES.length}`}</Button>
      </CardHeader>
      <CardContent className="flex flex-col">
        {TYPES.slice(0, all ? undefined : SHOWN).map((type) => {
          const text = messageText({ type, vars: SAMPLE }, "en", s.wording);
          return (
            <div key={type} className="row flex items-center gap-3">
              <span className="min-w-0 grow">
                <span className="flex flex-wrap items-center gap-2 font-medium">{text.title}{s.wording[type] && <Badge variant="secondary">Reworded</Badge>}</span>
                <span className="block text-sm text-muted-foreground">{text.body}</span>
              </span>
              <Button variant="ghost" aria-label={`Edit “${text.title}”`} onClick={() => { setDraft(s.wording[type] ?? TEXT[type]); setOpen(type); }}>Edit</Button>
            </div>
          );
        })}
      </CardContent>
      <Dialog disablePointerDismissal open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        {open && (
          <DialogContent className="max-h-[90dvh] overflow-y-auto">
            <DialogHeader><DialogTitle>Edit message</DialogTitle><DialogDescription>{wordsIn(open).length ? <>{wordsIn(open).map((w) => `{${w}}`).join(", ")} fill in by themselves</> : "Also changes messages already in the inbox"}</DialogDescription></DialogHeader>
            <form onSubmit={(e) => { e.preventDefault(); if (act((st) => saveWording(st, open, draft), "Saved").ok) setOpen(null); }}>
              <FieldGroup>
                {(["en", "fil"] as const).map((lang) => (
                  <fieldset key={lang} className="flex flex-col gap-3 rounded-2xl bg-muted p-4 [&_input]:bg-card [&_textarea]:bg-card">
                    <legend className="sr-only">{lang === "en" ? "English" : "Filipino"}</legend>
                    <p aria-hidden className="font-medium">{lang === "en" ? "English" : "Filipino"}</p>
                    <TextField label="Title" required value={draft[lang].title} onChange={(title) => set(lang, { title })} />
                    <Field><FieldLabel htmlFor={`body-${lang}`}>Message</FieldLabel><Textarea id={`body-${lang}`} required value={draft[lang].body} onChange={(e) => set(lang, { body: e.target.value })} /></Field>
                  </fieldset>
                ))}
                <div className="px-1"><p className="text-sm text-muted-foreground">Customers see</p><p className="pt-1 font-medium">{filled.title}</p><p>{filled.body}</p></div>
                <Button size="cta" type="submit">Save</Button>
                {s.wording[open] && <Button type="button" variant="ghost" onClick={() => { if (act((st) => saveWording(st, open, null), "Back to our wording").ok) setOpen(null); }}>Use the original</Button>}
              </FieldGroup>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </Card>
  );
}
