import type { Metadata } from "next";
import { AdminCustomersScreen } from "@/components/admin/customers-screen";

export const metadata: Metadata = { title: "Customers" };

export default function Page() {
  return <AdminCustomersScreen />;
}
