"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Screen } from "../screen";
import { useLang } from "../use-me";

export function NotFound() {
  const { t } = useLang();
  return (
    <Screen back="/visits" backLabel={t("Visits", "Mga visit")} title={t("We can’t find", "Hindi mahanap")} accent={t("that visit", "ang visit")}>
      <Link href="/visits" className={buttonVariants({ variant: "outline", className: "mx-5 h-11" })}>{t("See your visits", "Tingnan ang mga visit")}</Link>
    </Screen>
  );
}
