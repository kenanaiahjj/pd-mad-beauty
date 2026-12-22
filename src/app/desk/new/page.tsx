import type { Metadata } from "next";
import { Opened } from "@/components/desk/opened";

export const metadata: Metadata = { title: "New booking" };

export default function Page() {
  return <Opened kind="booking" />;
}
