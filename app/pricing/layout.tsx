import type { ReactNode } from "react";
import PricingNav from "./PricingNav";

export default function PricingLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PricingNav />
      {children}
    </>
  );
}
