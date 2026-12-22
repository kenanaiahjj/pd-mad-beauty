import type { Metadata } from "next";
import { StartScreen } from "@/components/customer/screens/start";

export const metadata: Metadata = { title: "Sign in" };

export default function Page() {
  return <StartScreen />;
}
