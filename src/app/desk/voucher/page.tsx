import type { Metadata } from "next";
import { VoucherScreen } from "@/components/desk/voucher-screen";

export const metadata: Metadata = { title: "Vouchers" };

export default function Page() {
  return <VoucherScreen />;
}
