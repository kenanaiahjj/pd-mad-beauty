import type { Metadata } from "next";
import { ClinicalScreen } from "@/components/staff/clinical-screen";

export const metadata: Metadata = { title: "Clinical review" };

export default function Page() {
  return <ClinicalScreen />;
}
