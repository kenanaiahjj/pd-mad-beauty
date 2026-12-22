import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "MAD Beauty", template: "%s · MAD Beauty" },
  description: "Book beauty services and manage your MAD Beauty rewards.",
};

export const viewport: Viewport = { themeColor: "#f7f5f4", viewportFit: "cover", interactiveWidget: "resizes-content" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
