"use client";

import { BadgeCheck, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DateInput } from "@/components/date-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useProblem } from "@/components/use-problem";
import { act } from "@/lib/demo/act";
import { getCustomer, saveProfile } from "@/lib/demo/rules";
import { run } from "@/lib/demo/store";
import type { Customer } from "@/lib/demo/types";
import { cn } from "@/lib/utils";
import { enablePush } from "../install-prompt";
import { ChangeEmail } from "../change-email";
import { Dock } from "../dock";
import { Panel, Screen } from "../screen";
import { useMe } from "../use-me";

/** One detail as a line: its name on the left, the value typed on the right. */
function FieldRow({ label, detail, error, children, ...props }: { label: string; detail?: string; error?: string } & React.ComponentProps<"input">) {
  return (
    <label className={cn("relative -mx-3 flex min-h-14 cursor-text items-center gap-4 rounded-xl px-3 transition-shadow duration-150 focus-within:bg-muted focus-within:ring-1 focus-within:ring-ring focus-within:ring-inset not-first:before:absolute not-first:before:inset-x-3 not-first:before:top-0 not-first:before:h-px not-first:before:bg-border", error && "ring-1 ring-bad-line ring-inset focus-within:ring-bad-line")}>
      <span className="min-w-fit has-[span]:min-w-0">{label}{error ? <span role="alert" className="block text-sm text-destructive">{error}</span> : detail && <span className="block text-sm text-muted-foreground">{detail}</span>}</span>
      {children ?? <input className="h-14 min-w-32 grow bg-transparent text-right text-base outline-none placeholder:text-muted-foreground" aria-invalid={!!error || undefined} {...props} />}
    </label>
  );
}

const list = "py-2 *:min-h-14";
const line = "flex items-center justify-between gap-4 border-border not-first:border-t";

export function ProfileScreen() {
  const { me, s, t } = useMe();
  const router = useRouter();
  const [form, setForm] = useState({ name: me.name, birthday: me.birthday, mobile: me.mobile });
  const [nameProblem, onNameInvalid] = useProblem(form.name, me.language);
  const [birthdayProblem, onBirthdayInvalid] = useProblem(form.birthday, me.language);
  const set = (change: Partial<Customer>) => run((s) => void Object.assign(getCustomer(s, me.id), change));
  const changed = form.name !== me.name || form.birthday !== me.birthday || form.mobile !== me.mobile;
  const toggles = [
    ["push", t("Preview notifications", "Mga abiso sa demo"), (on: boolean) => (on ? enablePush("", t("Preview notifications are on", "Naka-on ang mga abiso sa demo")) : set({ push: false }))],
    ["marketing", t("Offers by email and Messenger", "Mga offer sa email at Messenger"), (on: boolean) => set({ marketing: on })],
  ] as const;
  return (
    <Screen back="/" backLabel="Home" title={t("Your", "Ang")} accent={t("details", "detalye mo")}>
      <div className="flex flex-col gap-2">
        <Panel className="py-2">
          <form
            id="profile"
            onSubmit={(e) => {
              e.preventDefault();
              const saved = act((s, now) => { saveProfile(s, now, me.id, form); const c = getCustomer(s, me.id); return { name: c.name, birthday: c.birthday, mobile: c.mobile }; }, t("Saved", "Na-save"));
              if (saved.ok) setForm(saved.value);
            }}
          >
            <FieldRow label={t("Name", "Pangalan")} error={nameProblem} onInvalid={onNameInvalid} required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <FieldRow label={t("Birthday", "Kaarawan")} error={birthdayProblem}>
              <DateInput frame="ml-auto min-w-40" className="h-14 bg-transparent text-right outline-none" lang={me.language} autoComplete="bday" aria-invalid={!!birthdayProblem || undefined} onInvalid={onBirthdayInvalid} max={s.day} value={form.birthday} onChange={(e) => setForm({ ...form, birthday: e.target.value })} />
            </FieldRow>
            <FieldRow label="Mobile" detail={t("Backup reminders", "Backup na paalala")} type="tel" autoComplete="tel" placeholder={t("Optional", "Opsyonal")} value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
          </form>
          <div className="border-t">
            <ChangeEmail
              customerId={me.id}
              email={me.email}
              row={
                <>
                  Email
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate">{me.email}</span>
                    {me.verified ? <BadgeCheck role="img" aria-label={t("Verified", "Beripikado")} className="size-4.5 text-ok-foreground" strokeWidth={1.6} /> : <Badge variant="warn">{t("Not verified", "Hindi pa beripikado")}</Badge>}
                    <ChevronRight className="-mr-1 size-5 text-muted-foreground" strokeWidth={1.6} />
                  </span>
                </>
              }
            />
          </div>
        </Panel>
        <Panel className={list}>
          {toggles.map(([key, label, change]) => (
            <label key={key} className={cn(line, "cursor-pointer")}>{label}<Switch checked={me[key]} onCheckedChange={change} /></label>
          ))}
          <div className={cn(line, "py-2")}>
            <span>{t("Language", "Wika")}</span>
            <ToggleGroup aria-label={t("Language", "Wika")} variant="slot" value={[me.language]} onValueChange={(v) => v[0] && set({ language: v[0] as "en" | "fil" })}>
              <ToggleGroupItem value="en">English</ToggleGroupItem>
              <ToggleGroupItem value="fil">Filipino</ToggleGroupItem>
            </ToggleGroup>
          </div>
        </Panel>
        <h2 className="title px-5 pt-6 pb-2">Messenger</h2>
        <Panel className={list}>
          {s.lounges.map((l) => (
            <label key={l.id} className={cn(line, "cursor-pointer")}>
              {l.name}
              <Switch checked={me.messengerPages ? !!me.messengerPages[l.id] : me.messenger} onCheckedChange={(on) => run((state, at) => {
                const c = getCustomer(state, me.id);
                const pages = c.messengerPages ?? Object.fromEntries(state.lounges.map((x) => [x.id, c.messenger ? at : 0]));
                pages[l.id] = on ? at : 0;
                c.messengerPages = pages;
                c.messenger = Object.values(pages).some(Boolean);
              })} />
            </label>
          ))}
        </Panel>
        <Button
          variant="ghost"
          className="mx-4 mt-2 h-13 text-base"
          onClick={() => {
            run((s) => {
              s.lang = getCustomer(s, me.id).language;
              s.customerId = "";
              s.utm = { source: "", medium: "", campaign: "" };
            });
            router.replace("/start");
          }}
        >
          {t("Sign out", "Mag-sign out")}
        </Button>
      </div>
      <Dock open={changed}>
        <Button size="cta" type="submit" form="profile" disabled={!form.name.trim()}>{t("Save", "I-save")}</Button>
      </Dock>
    </Screen>
  );
}
