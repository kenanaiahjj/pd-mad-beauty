import { Badge } from "@/components/ui/badge";

/** Never cut short, because staff act on it. Long ones run over several lines. */
export const AllergyBadge = ({ allergy }: { allergy: string }) => (
  <Badge variant="bad" className="h-auto min-h-6.5 max-w-full min-w-0 shrink rounded-[13px] text-left wrap-anywhere whitespace-normal">Allergy: {allergy}</Badge>
);
