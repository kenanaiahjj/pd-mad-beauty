import type { Metadata } from "next";
import { OpenPanel } from "@/components/panels";
import { DayScreen } from "@/components/staff/day-screen";

export const metadata: Metadata = { title: "New booking" };

export default function Page() {
  return (
    <>
      <OpenPanel at="/me" panel={{ kind: "booking", own: true }} />
      <DayScreen />
    </>
  );
}
