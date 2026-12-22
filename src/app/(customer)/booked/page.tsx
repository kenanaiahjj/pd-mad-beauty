import type { Metadata } from "next";
import { BookedScreen } from "@/components/customer/screens/booked";

export const metadata: Metadata = { title: "Booked" };

export default function Page() {
  return <BookedScreen />;
}
