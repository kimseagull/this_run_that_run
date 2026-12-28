import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { WorkspaceProvider } from "@/components/layout/WorkspaceProvider";
import "./globals.css";
import "./workshop.css";
import "./budget.css";
import "./assembly.css";
import "./polish.css";

export const metadata: Metadata = {
  title: "이돌저돌 | 나만의 컴퓨터 작업실",
  description: "이거 돌아감? 저거 돌아감! 사기 전에 조립하고, 연결하고, 쓸 프로그램까지 넣어 보세요.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>
        <a className="skip-link" href="#main">본문으로 바로가기</a>
        <Header />
        <WorkspaceProvider>{children}</WorkspaceProvider>
      </body>
    </html>
  );
}
