import Link from "next/link";

const steps = [{ href: "/build", label: "조립하기" }, { href: "/desk", label: "연결하기" }, { href: "/desktop", label: "설치하기" }, { href: "/results", label: "결과" }];
export function StepNavigation({ current }: { current: number }) {
  return <nav className="step-navigation" aria-label="작업 진행 단계"><ol>{steps.map((step, i) => <li key={step.href}><Link href={step.href} aria-current={current === i ? "step" : undefined}><span>{String(i + 1).padStart(2, "0")}</span> {step.label}</Link></li>)}</ol></nav>;
}
