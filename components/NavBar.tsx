import Link from "next/link";
import { CQA_PRIMARY_NAV } from "@/lib/cqa-navigation";
import NavMenu from "@/components/NavMenu";
import { ThemeToggle } from "./ThemeToggle";
import { isNewCqaCheckoutAllowed } from "@/lib/cqa-launch-gate";

export function NavBar() {
  return (
    <>
      <div className="cqa-announcement">{isNewCqaCheckoutAllowed() ? "Turn your business into a digital vending machine — powered by an AI workforce." : <Link href="/founding-customers">Customer launch checks are in progress · Register founding-customer interest →</Link>}</div>
      <header className="site-header cqa-topbar">
        <div className="nav-shell cqa-nav-shell">
          <Link href="/" className="cqa-logo-lockup" aria-label="Creative Quality Australia home">
            <img
              src="/cqa-logo.svg"
              alt="Creative Quality Australia"
              className="cqa-logo-image"
            />
          </Link>

          <nav className="cqa-desktop-links" aria-label="Primary navigation">
            {CQA_PRIMARY_NAV.map(item => <Link key={item.href} href={item.href}>{item.label}</Link>)}
          </nav>

          <ThemeToggle />
          <NavMenu>
            <summary className="cqa-menu-trigger" aria-label="Open navigation menu">
              <span className="cqa-hamburger" aria-hidden="true"><i /><i /><i /></span>
              <b>MENU</b>
            </summary>
            <nav className="cqa-menu-panel" aria-label="Primary navigation">
              <div className="menu-panel-head">
                <span className="eyebrow">CQA NAVIGATION</span>
                <small>Vending Marketplace · AI Workforce</small>
              </div>
              {CQA_PRIMARY_NAV.map((item, index) => (
                <Link key={item.href} href={item.href}>{item.label}<span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span></Link>
              ))}
            </nav>
          </NavMenu>
        </div>
      </header>

      <nav className="mobile-dock" aria-label="Mobile navigation">
        {CQA_PRIMARY_NAV.map(item => (
          <Link key={item.href} href={item.href}>
            <b aria-hidden="true">{item.icon}</b><span>{item.href === "/workspace" ? "Dashboard" : item.label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
