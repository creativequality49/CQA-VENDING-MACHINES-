"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./pricing.module.css";

const links = [
  { href: "/pricing", label: "Monthly plans" },
  { href: "/pricing/kickstarter", label: "Kickstarter Backers" },
];

export default function PricingNav() {
  const pathname = usePathname();

  return (
    <nav className={`container ${styles.tabs}`} aria-label="Pricing options">
      {links.map(({ href, label }) => (
        <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
