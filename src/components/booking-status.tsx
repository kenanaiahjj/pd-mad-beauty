import { Badge } from "@/components/ui/badge";
import type { Booking, BookingStatus } from "@/lib/demo/types";

export const STATUS: Record<BookingStatus, { label: string; variant: "ok" | "warn" | "bad" | "soft" | "secondary" }> = {
  pending_fee: { label: "Pending fee", variant: "warn" },
  pending_review: { label: "Waiting for health check", variant: "warn" },
  confirmed: { label: "Confirmed", variant: "ok" },
  checked_in: { label: "Checked in", variant: "soft" },
  completed: { label: "Completed", variant: "secondary" },
  cancelled: { label: "Cancelled", variant: "bad" },
  no_show: { label: "No-show", variant: "bad" },
};

export const FEE: Record<Booking["feeStatus"], string> = {
  none: "No fee",
  due: "Not paid yet",
  paid: "Paid",
  forfeited: "Kept by the lounge",
  credited: "Moved to store credit",
  refunded: "Refunded",
  partly_refunded: "Partly refunded",
};

const FIL_STATUS: Record<BookingStatus, string> = {
  pending_fee: "Hindi pa bayad", pending_review: "Hinihintay ang health check",
  confirmed: "Kumpirmado", checked_in: "Naka-check in", completed: "Tapos na",
  cancelled: "Kinansela", no_show: "Hindi dumating",
};

export const FIL_FEE: typeof FEE = {
  none: "Walang bayad", due: "Hindi pa bayad", paid: "Bayad na", forfeited: "Napunta sa lounge",
  credited: "Naging store credit", refunded: "Naibalik ang bayad", partly_refunded: "Naibalik ang bahagi ng bayad",
};

export function BookingStatusBadge({ status, label, lang }: { status: BookingStatus; label?: string; lang?: "en" | "fil" }) {
  return <Badge variant={STATUS[status].variant}>{label ?? (lang === "fil" ? FIL_STATUS[status] : STATUS[status].label)}</Badge>;
}
