import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Trend Editor",
  description: "오늘과 이번 주의 AI 트렌드와 주요 이슈를 채팅으로 받아 보세요.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // 모바일 키보드가 열리면 레이아웃을 줄여 입력창을 키보드 위에 둔다.
  interactiveWidget: "resizes-content",
  themeColor: "#ABC1D1",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
