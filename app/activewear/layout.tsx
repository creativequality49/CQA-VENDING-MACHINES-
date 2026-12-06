import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "CQA Activewear collection preview",
  description: "Explore CQA Activewear designs and indicative AUD prices. Choose a preferred size, colour and quantity to enquire about the collection.",
  alternates: { canonical: "/activewear" },
};

export default function ActivewearLayout({ children }: { children: ReactNode }) {
  return children;
}
