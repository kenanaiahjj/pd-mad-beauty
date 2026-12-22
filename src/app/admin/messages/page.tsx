import type { Metadata } from "next";
import { MessagesScreen } from "@/components/admin/messages-screen";

export const metadata: Metadata = { title: "Messages" };

export default function Page() {
  return <MessagesScreen />;
}
