import type { Metadata } from "next";
import { HomeScreen } from "@/components/customer/screens/home";

export const metadata: Metadata = { title: "Home" };

export default function Page() {
  return <HomeScreen />;
}
