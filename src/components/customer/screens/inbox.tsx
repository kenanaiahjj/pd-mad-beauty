"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { messageText } from "@/lib/demo/messages";
import { openMessage } from "@/lib/demo/rules";
import { run } from "@/lib/demo/store";
import { stamp } from "@/lib/demo/time";
import { cn } from "@/lib/utils";
import { Panel, Screen } from "../screen";
import { useMe } from "../use-me";

/** How many messages show at first. */
const RECENT = 15;

export function InboxScreen() {
  const { s, me, lang, t } = useMe();
  const [all, setAll] = useState(false);
  const messages = s.messages.filter((m) => m.customerId === me.id && m.channel === "Push").sort((a, b) => b.at - a.at);
  return (
    <Screen back="/" backLabel="Home" title={t("Your", "Ang")} accent={t("inbox", "inbox mo")}>
      {!messages.length && <Panel>{t("Nothing here yet.", "Wala pang laman.")}</Panel>}
      {messages.length > 0 && <ul className="mx-4 divide-y rounded-3xl bg-card px-5 py-1">
        {(all ? messages : messages.slice(0, RECENT)).map((m) => {
          const text = messageText(m, lang, s.wording);
          const href = m.bookingId ? `/visit?id=${m.bookingId}` : "/wallet";
          return (
            <li key={m.id}>
              <Link href={href} onClick={() => run((st, at) => openMessage(st, at, m.id))} className="flex gap-3 py-4.5 transition-opacity duration-150 active:opacity-60">
                <span className={cn("mt-2 size-2 shrink-0 rounded-full", m.read ? "bg-transparent" : "bg-primary")} />
                <span>
                  {!m.read && <span className="sr-only">{t("New", "Bago")}</span>}
                  <span className="block font-medium">{text.title}</span>
                  <span className="block text-[15px]">{text.body}</span>
                  <span className="block pt-1 text-sm text-muted-foreground">{stamp(m.at, lang)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>}
      {!all && messages.length > RECENT && <Button variant="ghost" className="mx-auto mt-3 flex h-11" onClick={() => setAll(true)}>{t("Show all", "Ipakita lahat")}</Button>}
    </Screen>
  );
}
