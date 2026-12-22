"use client";

import { PageTitle } from "@/components/app-shell";
import { Calendar } from "@/components/calendar";
import { usePanels } from "@/components/panels";
import { Button } from "@/components/ui/button";

export function BookingsScreen() {
  const { show } = usePanels();
  return (
    <>
      <PageTitle title="All" accent="bookings"><Button onClick={() => show({ kind: "booking" })}>New booking</Button></PageTitle>
      <Calendar />
    </>
  );
}
