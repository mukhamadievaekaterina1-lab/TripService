import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "KeyIn",
  description: "Счёт поездки и оплата остатка за номер в отеле",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
