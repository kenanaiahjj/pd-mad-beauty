import { cn } from "@/lib/utils";

/** The notice behind the consent box. Sign-up and the counter show the same words. */
export function PrivacyNotice({ lang = "en", className }: { lang?: "en" | "fil"; className?: string }) {
  const t = (en: string, fil: string) => (lang === "fil" ? fil : en);
  return (
    <details className={cn("text-sm", className)}>
      <summary className="w-fit cursor-pointer list-none py-2 text-muted-foreground underline underline-offset-4 [&::-webkit-details-marker]:hidden">{t("Privacy notice", "Paunawa sa privacy")}</summary>
      <p className="pt-2">{t("This preview stores your details, visits and points in this browser. Lounge staff use them for bookings and reminders. Marketing is optional. Use sample details only.", "Sa browser na ito naka-save ang detalye, mga pagbisita at puntos mo. Ginagamit ito ng staff para sa booking at paalala. Opsyonal ang mga alok. Gumamit lang ng halimbawang detalye.")}</p>
    </details>
  );
}
