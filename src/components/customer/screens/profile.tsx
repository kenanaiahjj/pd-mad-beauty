"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TextField } from "@/components/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { act } from "@/lib/demo/act";
import { getCustomer, track } from "@/lib/demo/rules";
import { run } from "@/lib/demo/store";
import type { Customer } from "@/lib/demo/types";
import { enablePush } from "../install-prompt";
import { ChangeEmail } from "../change-email";
import { Panel, Screen } from "../screen";
import { useMe } from "../use-me";

export function ProfileScreen() {
  const { me, s, t } = useMe();
  const router = useRouter();
  const [form, setForm] = useState({ name: me.name, birthday: me.birthday, mobile: me.mobile });
  const set = (change: Partial<Customer>) => run((s) => void Object.assign(getCustomer(s, me.id), change));
  const toggles = [
    ["push", t("Preview notifications", "Mga abiso sa demo"), (on: boolean) => (on ? enablePush("", t("Preview notifications are on", "Naka-on ang mga abiso sa demo")) : set({ push: false }))],
    ["marketing", t("News and offers", "Balita at offers"), (on: boolean) => set({ marketing: on })],
  ] as const;
  return (
    <Screen back="/" backLabel="Home" title={t("Your", "Ang")} accent={t("details", "detalye mo")}>
      <div className="flex flex-col gap-2">
        <Panel>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              act((s, now) => {
                const c = getCustomer(s, me.id);
                if (!c.mobile && form.mobile.trim()) track(s, now, "Mobile Number Added", "pwa", { customer_id: me.id, via: "profile" });
                Object.assign(c, { name: form.name.trim() || c.name, birthday: form.birthday, mobile: form.mobile.trim() });
              }, t("Saved", "Na-save"));
            }}
          >
            <FieldGroup>
              <div className="flex items-center justify-between gap-4">
              <p className="min-w-0"><span className="block pb-1.5 wrap-anywhere">{me.email}</span><Badge variant={me.verified ? "ok" : "warn"}>{me.verified ? t("Verified", "Verified") : t("Not verified", "Hindi pa verified")}</Badge></p>
              <ChangeEmail short customerId={me.id} email={me.email} />
              </div>
              <TextField label={t("Name", "Pangalan")} required value={form.name} onChange={(name) => setForm({ ...form, name })} />
              <TextField label={t("Birthday (optional)", "Kaarawan (opsyonal)")} type="date" value={form.birthday} onChange={(birthday) => setForm({ ...form, birthday })} />
              <TextField label={t("Mobile number (optional)", "Mobile number (opsyonal)")} type="tel" value={form.mobile} onChange={(mobile) => setForm({ ...form, mobile })} hint={t("For backup reminders only", "Para lang sa backup na paalala")} />
              <Button type="submit" className="mt-1 h-13 text-base">{t("Save", "I-save")}</Button>
            </FieldGroup>
          </form>
        </Panel>
        <Panel className="divide-y pb-3 *:py-3.5">
          <h2 className="title border-0 pt-0! pb-1!">{t("Messenger by lounge", "Messenger bawat lounge")}</h2>
          {s.lounges.map(l => (
            <label key={l.id} className="flex items-center justify-between gap-4">
              {l.name}
              <Switch checked={me.messengerPages ? !!me.messengerPages[l.id] : me.messenger} onCheckedChange={(on) => run((state, at) => {
                const c = getCustomer(state, me.id);
                const pages = c.messengerPages ?? Object.fromEntries(state.lounges.map(x => [x.id, c.messenger ? at : 0]));
                pages[l.id] = on ? at : 0;
                c.messengerPages = pages;
                c.messenger = Object.values(pages).some(Boolean);
              })} />
            </label>
          ))}
          {toggles.map(([key, label, change]) => (
            <label key={key} className="flex cursor-pointer items-center justify-between gap-4">{label}<Switch checked={me[key]} onCheckedChange={change} /></label>
          ))}
        </Panel>
        <Panel className="flex items-center justify-between gap-4">
          <span>{t("Language", "Wika")}</span>
          <ToggleGroup aria-label={t("Language", "Wika")} variant="slot" value={[me.language]} onValueChange={(v) => v[0] && set({ language: v[0] as "en" | "fil" })}>
            <ToggleGroupItem value="en">English</ToggleGroupItem>
            <ToggleGroupItem value="fil">Filipino</ToggleGroupItem>
          </ToggleGroup>
        </Panel>
        <Button
          variant="ghost"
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
    </Screen>
  );
}
