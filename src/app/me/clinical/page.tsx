import type { Metadata } from "next";
import { ClinicalScreen } from "@/components/staff/clinical-screen";

export const metadata: Metadata = { title: "Health checks" };

export default function Page() {
  return <ClinicalScreen />;
}
