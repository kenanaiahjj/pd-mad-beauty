import type { Metadata } from "next";
import { VoucherScreen } from "@/components/customer/screens/voucher";

export const metadata: Metadata = { title: "Make a voucher" };

export default function Page() {
  return <VoucherScreen />;
}
