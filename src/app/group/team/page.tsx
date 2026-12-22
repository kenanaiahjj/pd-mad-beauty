import type { Metadata } from "next";
import { TeamScreen } from "@/components/group/team-screen";

export const metadata: Metadata = { title: "Team and access" };

export default function Page() {
  return <TeamScreen />;
}
