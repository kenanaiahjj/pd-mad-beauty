import type { Metadata } from "next";
import { LoungesScreen } from "@/components/admin/lounges-screen";

export const metadata: Metadata = { title: "Lounges" };

export default function Page() {
  return <LoungesScreen />;
}
