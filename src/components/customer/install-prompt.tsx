"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { act } from "@/lib/demo/act";
import { getCustomer, track } from "@/lib/demo/rules";
import { Panel } from "./screen";
import { useMe } from "./use-me";

type InstallEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Shown after a booking: turn on notifications, then add the app to the home screen. */
export function InstallPrompt({ loungeId }: { loungeId: string }) {
  const { me, t } = useMe();
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [showHow, setShowHow] = useState(false);
  const [installed, setInstalled] = useState(() => window.matchMedia("(display-mode: standalone)").matches);

  useEffect(() => {
    const ready = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    const done = () => {
      setInstalled(true);
    };
    window.addEventListener("beforeinstallprompt", ready);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", ready);
      window.removeEventListener("appinstalled", done);
    };
  }, [loungeId]);

  if (me.push && installed) return null;
  return (
    <Panel className="mt-2 flex flex-col gap-4">
      {!me.push && (
        <div className="flex items-center justify-between gap-4">
          <p>{t("Reminders on this phone", "Mga paalala sa phone na ito")}</p>
          <Button variant="secondary" onClick={() => enablePush(loungeId, t("Preview notifications are on", "Naka-on ang mga abiso sa demo"))}>
            {t("Turn on", "I-on")}
          </Button>
        </div>
      )}
      {!installed && (
        <div className="flex items-center justify-between gap-4">
          <p>{t("Add to home screen", "Ilagay sa home screen")}</p>
          <Button
            variant="secondary"
            onClick={async () => {
              if (!install) return setShowHow(true);
              await install.prompt();
              setInstall(null);
            }}
          >
            {t("Add", "Idagdag")}
          </Button>
        </div>
      )}
      {showHow && (
        <p className="reveal text-sm text-muted-foreground">
          {t("In your browser menu, choose Add to Home Screen.", "Sa menu ng browser, piliin ang Add to Home Screen.")}
        </p>
      )}
    </Panel>
  );
}

export function enablePush(loungeId: string, message: string) {
  return act((s, now) => {
    const customer = getCustomer(s, s.customerId);
    if (customer.push) return;
    customer.push = true;
    track(s, now, "Push Enabled", "pwa", { customer_id: s.customerId, lounge_id: loungeId || "group" });
  }, message);
}
