import { isNewCqaCheckoutAllowed } from "@/lib/cqa-launch-gate";
import Onboarding, { type CheckoutMode } from "./onboarding-client";

export const dynamic = "force-dynamic";

export default function OnboardingPage() {
  const checkoutMode: CheckoutMode = !isNewCqaCheckoutAllowed()
    ? "held"
    : process.env.VERCEL_ENV === "preview" ? "test" : "live";
  return <Onboarding checkoutMode={checkoutMode} />;
}
