import Link from "next/link";
import styles from "@/app/journey.module.css";

const items = [
  { id: "build", label: "Build My Machine", href: "/onboarding" },
  { id: "workspace", label: "Business Workspace", href: "/workspace" },
  { id: "automations", label: "Automations", href: "/automations" },
  { id: "pricing", label: "Pricing", href: "/pricing" },
] as const;

export default function JourneyNav({ current }: { current: (typeof items)[number]["id"] }) {
  return (
    <nav className={styles.journeyNav} aria-label="CQA machine tools">
      {items.map(({ id, label, href }) => (
        <Link href={href} key={id} aria-current={id === current ? "page" : undefined}>{label}</Link>
      ))}
    </nav>
  );
}
