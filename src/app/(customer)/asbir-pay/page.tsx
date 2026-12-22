import type { Metadata } from "next";
import { AsbirPayScreen } from "@/components/customer/screens/asbir-pay";

export const metadata: Metadata = { title: "Asbir Pay test checkout" };

export default function Page() {
  return <AsbirPayScreen />;
}
