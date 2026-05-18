import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "像素地牢图书馆",
  description: "二维像素平台跳跃式个人阅读空间"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
