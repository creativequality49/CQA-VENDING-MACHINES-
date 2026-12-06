import { Suspense } from "react";
import { isNewCqaCheckoutAllowed } from "@/lib/cqa-launch-gate";
import OnboardingForm from "./OnboardingForm";

export const metadata = {
  title: "Build your digital vending machine",
  description: "Preview a branded digital vending machine, compare CQA plans and save your draft.",
  alternates: { canonical: "/onboarding" },
};

export const dynamic = "force-dynamic";

export default function OnboardingPage() {
  return (
    <main className="container cqa-onboarding-page cqa-premium-builder cqa-titanium" style={{ paddingTop: "2.5rem", paddingBottom: "4rem" }}>
      <Suspense fallback={<p role="status">Loading onboarding…</p>}>
        <OnboardingForm checkoutAllowed={isNewCqaCheckoutAllowed()} />
      </Suspense>
    </main>
  );
}
