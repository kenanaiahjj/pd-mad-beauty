import type { Metadata } from "next";
import { PayScreen } from "@/components/customer/screens/pay";

export const metadata: Metadata = { title: "Reservation fee" };

export default function Page() {
  return <PayScreen />;
}
