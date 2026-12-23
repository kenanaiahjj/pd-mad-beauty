"use client";

import { PageTitle } from "@/components/app-shell";
import { FrontDesk } from "@/components/desk/front-desk";
import { Calendar } from "@/components/calendar";
import { LeftOpen } from "@/components/needs-moving";
import { usePanels } from "@/components/panels";
import { Button } from "@/components/ui/button";

export function CalendarScreen() {
  const { show } = usePanels();
  return (
    <>
      <PageTitle title="Calendar"><Button onClick={() => show({ kind: "booking" })}>New booking</Button></PageTitle>
      <LeftOpen />
      <Calendar top={(loungeId) => <FrontDesk loungeId={loungeId} />} />
    </>
  );
}
