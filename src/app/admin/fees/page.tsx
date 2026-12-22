import type { Metadata } from "next";
import { FeesScreen } from "@/components/admin/fees-screen";

export const metadata: Metadata = { title: "Fees and refunds" };

export default function Page() {
  return <FeesScreen />;
}
