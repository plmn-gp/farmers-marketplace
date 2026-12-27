import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Agri Data",
  description: "Статистически атлас на българското земеделие.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
