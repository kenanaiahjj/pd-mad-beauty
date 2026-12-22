import type { Metadata } from "next";
import { BookScreen } from "@/components/customer/screens/book";

export const metadata: Metadata = { title: "Book a visit" };

export default function Page() {
  return <BookScreen />;
}
