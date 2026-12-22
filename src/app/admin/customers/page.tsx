import type { Metadata } from "next";
import { AdminCustomersScreen } from "@/components/admin/customers-screen";

export const metadata: Metadata = { title: "Customers and points" };

export default function Page() {
  return <AdminCustomersScreen />;
}
