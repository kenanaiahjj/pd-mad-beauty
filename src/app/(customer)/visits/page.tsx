import type { Metadata } from "next";
import { VisitsScreen } from "@/components/customer/screens/visits";

export const metadata: Metadata = { title: "Visits" };

export default function Page() {
  return <VisitsScreen />;
}
