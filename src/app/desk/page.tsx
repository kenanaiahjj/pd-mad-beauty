import type { Metadata } from "next";
import { CalendarScreen } from "@/components/desk/calendar-screen";

export const metadata: Metadata = { title: "Calendar" };

export default function Page() {
  return <CalendarScreen />;
}
