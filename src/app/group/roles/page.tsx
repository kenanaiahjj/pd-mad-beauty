import type { Metadata } from "next";
import { RolesScreen } from "@/components/group/roles-screen";

export const metadata: Metadata = { title: "Roles" };

export default function Page() {
  return <RolesScreen />;
}
