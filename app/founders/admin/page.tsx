import type { Metadata } from "next";
import FoundersWorkspace from "../FoundersWorkspace";

export const metadata: Metadata = {
  title: "Founding members administration",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <FoundersWorkspace admin />;
}
