import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MJL Fulfillment — фулфилмент для маркетплейсов в Москве",
  description: "Полный цикл фулфилмента для Wildberries, Ozon, Яндекс Маркета и других маркетплейсов. Склад 24/7 в Беседах, МКАД 19-й км.",
  applicationName: "MJL Fulfillment",
  openGraph: {
    title: "MJL Fulfillment — логистика, которой можно управлять",
    description: "Приёмка, хранение, упаковка и отгрузка поставок маркетплейсов в Москве.",
    type: "website",
    locale: "ru_RU"
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0B0F19"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}