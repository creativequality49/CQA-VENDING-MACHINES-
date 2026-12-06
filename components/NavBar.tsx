import Link from "next/link";
import { CQA_PRIMARY_NAV } from "@/lib/cqa-navigation";
import NavMenu from "@/components/NavMenu";
import styles from "./NavBar.module.css";

export function NavBar() {
  return (
    <header className="site-header cqa-topbar">
      <div className="nav-shell cqa-nav-shell">
        <Link href="/" className="cqa-logo-lockup" aria-label="Creative Quality Australia home">
          <img src="/cqa-logo.svg" alt="Creative Quality Australia" className="cqa-logo-image" />
        </Link>
        <nav className="cqa-desktop-links" aria-label="Primary navigation">
          {CQA_PRIMARY_NAV.map(item => <Link key={item.href} href={item.href}>{item.label}</Link>)}
        </nav>
        <div className={styles.mobileMenu}>
          <NavMenu>
            <summary className="cqa-menu-trigger" aria-label="Open navigation menu">
              <span className="cqa-hamburger" aria-hidden="true"><i /><i /><i /></span>
              <b>Menu</b>
            </summary>
            <nav className="cqa-menu-panel" aria-label="Primary navigation">
              {CQA_PRIMARY_NAV.map(item => <Link key={item.href} href={item.href}>{item.label}</Link>)}
            </nav>
          </NavMenu>
        </div>
      </div>
    </header>
  );
}
