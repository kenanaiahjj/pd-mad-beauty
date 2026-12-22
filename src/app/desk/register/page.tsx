import type { Metadata } from "next";
import { Opened } from "@/components/desk/opened";

export const metadata: Metadata = { title: "Register" };

export default function Page() {
  return <Opened kind="register" />;
}
