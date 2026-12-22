import type { Metadata } from "next";
import { RulesScreen } from "@/components/admin/rules-screen";

export const metadata: Metadata = { title: "Rules and pairs" };

export default function Page() {
  return <RulesScreen />;
}
