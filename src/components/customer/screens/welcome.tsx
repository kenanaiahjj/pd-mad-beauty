"use client";

import { useEffect } from "react";
import { recordMemberQr } from "@/lib/demo/rules";
import { run } from "@/lib/demo/store";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { memberCode, Qr } from "@/components/qr";
import { buttonVariants } from "@/components/ui/button";
import { balance } from "@/lib/demo/rules";
import { Dock } from "../dock";
import { useMe } from "../use-me";

const step = (i: number) => ({ "--i": i }) as React.CSSProperties;

export function WelcomeScreen() {
  const { s, me, t } = useMe();
  useEffect(() => {
    if (!me.id) return;
    const frame = requestAnimationFrame(() => run((s, at) => recordMemberQr(s, at, me.id)));
    return () => cancelAnimationFrame(frame);
  }, [me.id]);
  const next = useSearchParams().get("next") ?? "/";
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-8 pt-10 pb-36 text-center">
      <div className="aura rise rounded-[36px] p-6">
        <span className="aura-light" aria-hidden="true" />
        <div className="rounded-[26px] bg-white p-5">
          <Qr value={memberCode(me.id)} label={t("Your member QR code", "Ang member QR code mo")} className="size-44" />
        </div>
      </div>
      <h1 className="display rise pt-12" style={step(1)}>
        {t("You’re in,", "Kasali ka na,")} {me.name.split(" ")[0]}
      </h1>
      <p className="rise mt-3 max-w-76 text-balance text-muted-foreground" style={step(2)}>
        {t(`${balance(s, me.id)} welcome points added`, `May ${balance(s, me.id)} welcome points ka na`)}
      </p>
      <Dock>
        <Link href={/^\/(?![/\\])/.test(next) ? next : "/"} className={buttonVariants({ size: "cta" })}>{t("Continue", "Magpatuloy")}</Link>
      </Dock>
    </main>
  );
}
