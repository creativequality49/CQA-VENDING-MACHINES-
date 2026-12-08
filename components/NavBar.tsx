"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CQA_PRIMARY_NAV } from "@/lib/cqa-navigation";
import NavMenu from "@/components/NavMenu";
import styles from "./NavBar.module.css";

function activeSection(path: string) {
  if (path === "/") return "/";
  const section = path.split("/")[1];
  if (["marketplace", "machine", "machines", "digital-products"].includes(section)) {
    return path.startsWith("/marketplace/library") ? "/workspace" : "/marketplace";
  }
  if (["pricing", "workers", "automations", "onboarding", "launch-machine"].includes(section)) return "/pricing";
  if (["workspace", "owner", "account", "vault"].includes(section)) return "/workspace";
}

export function NavBar() {
  const path = usePathname();
  const active = activeSection(path ?? "");
  const links = CQA_PRIMARY_NAV.map(item => (
    <Link key={item.href} href={item.href} aria-current={active === item.href ? (path === item.href ? "page" : "location") : undefined}>
      {item.label}
    </Link>
  ));
  return (
    <header className="site-header cqa-topbar">
      <div className="nav-shell cqa-nav-shell">
        <Link href="/" className="cqa-logo-lockup" aria-label="Creative Quality Australia home">
          <Image src="/cqa-logo.svg" alt="Creative Quality Australia" width={192} height={54} unoptimized className="cqa-logo-image" />
        </Link>
        <nav className="cqa-desktop-links" aria-label="Primary navigation">
          {links}
        </nav>
        <div className={styles.mobileMenu}>
          <NavMenu>
            <summary className="cqa-menu-trigger">
              <span className="cqa-hamburger" aria-hidden="true"><i /><i /><i /></span>
              <b>Menu</b>
            </summary>
            <nav className="cqa-menu-panel" aria-label="Primary navigation">
              {links}
            </nav>
          </NavMenu>
        </div>
      </div>
    </header>
  );
}
