"use client";

import { PageTitle } from "@/components/app-shell";
import { Arriving } from "@/components/desk/arriving";
import { Calendar } from "@/components/calendar";
import { usePanels } from "@/components/panels";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/lib/demo/store";
import { fullDate, longDay } from "@/lib/demo/time";

export function CalendarScreen() {
  const { state } = useDemo();
  const { show } = usePanels();
  return (
    <>
      <PageTitle title={`${longDay(state.day)},`} accent={fullDate(state.day)}><Button onClick={() => show({ kind: "booking" })}>New booking</Button></PageTitle>
      <Arriving />
      <Calendar />
    </>
  );
}
