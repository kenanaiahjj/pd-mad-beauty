import type { Metadata } from "next";
import { WelcomeScreen } from "@/components/customer/screens/welcome";

export const metadata: Metadata = { title: "Welcome" };

export default function Page() {
  return <WelcomeScreen />;
}
