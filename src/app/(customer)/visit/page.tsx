import type { Metadata } from "next";
import { VisitScreen } from "@/components/customer/screens/visit";

export const metadata: Metadata = { title: "Your visit" };

export default function Page() {
  return <VisitScreen />;
}
