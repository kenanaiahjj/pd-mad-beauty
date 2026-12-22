import type { Metadata } from "next";
import { StaffScreen } from "@/components/admin/staff-screen";

export const metadata: Metadata = { title: "Staff schedules" };

export default function Page() {
  return <StaffScreen />;
}
