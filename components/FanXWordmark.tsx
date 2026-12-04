import type { CSSProperties } from "react";

export default function FanXWordmark({ className, style }: { className?: string; style?: CSSProperties }) {
  return <span className={className} style={{ display: "inline-flex", alignItems: "center", minHeight: 44, color: "#ff8ec4", fontWeight: 850, fontSize: "1.125rem", letterSpacing: "-.035em", ...style }}>FanXFantasy</span>;
}
