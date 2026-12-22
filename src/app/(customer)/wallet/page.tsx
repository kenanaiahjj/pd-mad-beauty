import type { Metadata } from "next";
import { WalletScreen } from "@/components/customer/screens/wallet";

export const metadata: Metadata = { title: "Wallet" };

export default function Page() {
  return <WalletScreen />;
}
