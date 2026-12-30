import Link from "next/link";

type ButtonLinkProps = {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary";
  arrow?: boolean;
};

export function ButtonLink({ href, children, variant = "primary", arrow = false }: ButtonLinkProps) {
  return <Link className={`button button-${variant}`} href={href}>{children}{arrow && <span aria-hidden="true">→</span>}</Link>;
}
