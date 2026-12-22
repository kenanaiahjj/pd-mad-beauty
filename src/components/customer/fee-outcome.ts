import type { FeeOutcome } from "@/lib/demo/types";

export function feeOutcome(outcome: FeeOutcome, lang: "en" | "fil") {
  const labels = {
    credit: ["store credit", "store credit"],
    refund: ["refund", "ibabalik ang bayad"],
    forfeit: ["no refund", "hindi ibabalik ang bayad"],
  };
  return labels[outcome][lang === "fil" ? 1 : 0];
}
