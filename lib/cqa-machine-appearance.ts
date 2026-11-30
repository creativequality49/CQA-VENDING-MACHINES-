import type { CSSProperties } from "react";
import { parseMachineOfferLayout } from "@/lib/cqa-machine-demo";

export function machineColour(value: unknown): string | undefined {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : undefined;
}

export function machineAppearance(customization?: Record<string, unknown> | null) {
  const primary = machineColour(customization?.primaryColor);
  const secondary = machineColour(customization?.secondaryColor);
  const styles = {
    ...(primary ? {
      "--machine-accent": primary,
      "--machine-accent-rgb": [1, 3, 5].map((start) => parseInt(primary.slice(start, start + 2), 16)).join(","),
    } : {}),
    ...(secondary ? { "--machine-secondary": secondary } : {}),
  } as CSSProperties;

  return {
    styles,
    layout: parseMachineOfferLayout(customization?.offerLayout),
    headline: typeof customization?.storefrontHeadline === "string" ? customization.storefrontHeadline.trim() : "",
    subheadline: typeof customization?.storefrontSubheadline === "string" ? customization.storefrontSubheadline.trim() : "",
  };
}
