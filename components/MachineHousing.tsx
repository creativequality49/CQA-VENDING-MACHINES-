import type { ReactNode } from "react";

/** Brushed-chrome vending housing. The rail is decorative; real actions stay in the screen. */
export function MachineHousing({ children }: { children: ReactNode }) {
  return (
    <div className="cqa-housing">
      <div className="cqa-housing-case">
        <div className="cqa-housing-screen" data-theme-art>{children}</div>
        <aside className="cqa-housing-rail" aria-hidden="true">
          <strong>CQA</strong>
          <span className="cqa-housing-nfc">
            <svg viewBox="0 0 48 48" width="36" height="36">
              <rect x="6" y="6" width="36" height="36" rx="8" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M16 30c2.2-4 5-6 8-6s5.8 2 8 6" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M20 30c1.2-2 2.6-3 4-3s2.8 1 4 3" fill="none" stroke="currentColor" strokeWidth="2" />
              <circle cx="24" cy="31" r="1.4" fill="currentColor" />
            </svg>
            TAP TO START
          </span>
          <span className="cqa-housing-pad"><i /><i /><i /><i /><i /><i /><i /><i /><i /></span>
          <span className="cqa-housing-card" />
        </aside>
      </div>
      <p className="cqa-housing-tray"><span>PUSH / COLLECT YOUR PRODUCTS</span></p>
    </div>
  );
}
