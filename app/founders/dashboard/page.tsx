import type { Metadata } from "next";
import FoundersWorkspace from "../FoundersWorkspace";

export const metadata: Metadata = {
  title: "Founding member dashboard",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <FoundersWorkspace />;
}
