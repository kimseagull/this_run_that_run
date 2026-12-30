"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Header() {
  const pathname = usePathname();
  const inWorkshop = ["/build", "/desk", "/desktop", "/results"].includes(pathname);
  return <header className="site-header"><div className="header-inner"><Link className="wordmark" href="/" aria-label="이돌저돌 홈">이돌저돌<span className="brand-mark" aria-hidden="true">!</span></Link><nav aria-label="주 메뉴"><Link href="/recommendations" aria-current={pathname === "/recommendations" ? "page" : undefined}>AI 추천</Link><Link href="/build" aria-current={inWorkshop ? "true" : undefined}>작업실</Link><Link href="/my-pc" aria-current={pathname === "/my-pc" ? "page" : undefined}>내 컴퓨터</Link></nav></div></header>;
}
