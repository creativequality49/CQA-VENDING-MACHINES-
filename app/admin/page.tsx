import type { Metadata } from "next";
import FleetDashboard from "./FleetDashboard";

export const metadata: Metadata = {
  title: "Fleet Command",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <FleetDashboard />;
}
