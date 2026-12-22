import type { Metadata } from "next";
import { DayScreen } from "@/components/staff/day-screen";

export const metadata: Metadata = { title: "My day" };

export default function Page() {
  return <DayScreen />;
}
