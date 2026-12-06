"use client";

import { useEffect, useState } from "react";
import { useCustomerSession } from "@/components/customer/useCustomerSession";

const labels = {
  businesses: "Business accounts",
  machines: "Live machines",
  offers: "Active offers",
  paidOrders: "Paid orders",
  fulfilment: "Fulfilment in progress",
  subscriptions: "Active or trialling plans",
  aiRuns: "Recorded AI runs",
  automations: "Recorded automation runs",
};
type Metrics = Partial<Record<keyof typeof labels, number | null>>;

export default function FleetDashboard() {
  const { status, key, request, error: sessionError, logout } = useCustomerSession("/admin");
  const [result, setResult] = useState<{ key: string; metrics?: Metrics; error?: string }>();
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (status !== "ready") return;
    const controller = new AbortController();
    void request<{ metrics: Metrics }>("/api/admin/fleet", { signal: controller.signal })
      .then(({ metrics }) => { if (!controller.signal.aborted) setResult({ key, metrics }); })
      .catch((error) => {
        if (!controller.signal.aborted && error?.name !== "AbortError") setResult({ key, error: error.message });
      });
    return () => controller.abort();
  }, [key, refresh, request, status]);

  const current = status === "ready" && result?.key === key ? result : undefined;
  const error = sessionError || current?.error;

  function retry() {
    if (status === "unavailable") {
      window.location.reload();
      return;
    }
    setResult(undefined);
    setRefresh((value) => value + 1);
  }
  return (
    <main className="container section-block">
      <header className="section-heading">
        <div>
          <h1>Fleet Command</h1>
          <p>Platform totals from the CQA database.</p>
        </div>
        {status === "ready" && <button className="button ghost" type="button" onClick={() => void logout()}>Sign out</button>}
      </header>
      {error ? <div role="alert"><p>{error}</p><button className="button ghost" type="button" onClick={retry}>Retry</button></div>
        : !current?.metrics ? <p role="status">Checking access and loading fleet data…</p>
        : <dl className="flow-grid">{Object.entries(labels).map(([key, label]) => {
          const value = current.metrics?.[key as keyof Metrics];
          return <div className="flow-card" key={key}><dt>{label}</dt><dd>{value == null ? "Unavailable" : value.toLocaleString("en-AU")}</dd></div>;
        })}</dl>}
    </main>
  );
}
