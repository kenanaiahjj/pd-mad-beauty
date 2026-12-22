import type { Metadata } from "next";
import { ReconciliationScreen } from "@/components/admin/reconciliation-screen";

export const metadata: Metadata = { title: "Reconciliation" };

export default function Page() {
  return <ReconciliationScreen />;
}
