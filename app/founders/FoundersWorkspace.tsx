"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ErrorPanel, LoadingPanel, PortalFrame } from "@/components/customer/PortalFrame";
import { useCustomerSession } from "@/components/customer/useCustomerSession";
import { findFoundingPackage } from "@/lib/cqa-founders-config";
import styles from "./workspace.module.css";

type Reservation = {
  id: string;
  package_id: string;
  email?: string;
  status: string;
  created_at: string;
};

type Order = Reservation & {
  amount_cents: number;
  refunded_cents: number;
  mode: "test" | "live";
  estimated_delivery: string | null;
  activated_at: string | null;
  access_ends_at: string | null;
  machine_id: string | null;
  machine_candidates?: { id: string; slug: string; title: string }[];
  machine_slug: string | null;
  ai_allowance: number | null;
  storage_allowance_bytes: number | null;
  support_note?: string | null;
};

type Download = { id: string; order_id: string; version: string; filename: string };
type Revenue = { grossCents: number; refundedCents: number; netCents: number };

type Workspace = {
  reservations: Reservation[];
  orders: Order[];
  downloads?: Download[];
  revenue?: Revenue;
  testRevenue?: Revenue;
};

function packageLabel(id: string) {
  const offer = findFoundingPackage(id);
  if (!offer) return id;
  return offer.months ? `${offer.name} · ${offer.months} months` : offer.name;
}

const statusLabels: Record<string, string> = {
  reserved: "Reservation received",
  converted: "Converted to an order",
  checkout_pending: "Checkout started",
  awaiting_payment: "Waiting for payment confirmation",
  queued: "In the machine setup queue",
  provisioning: "Machine setup in progress",
  active: "Machine active",
  delivered: "Download ready",
  refund_pending: "Refund in progress",
  refunded: "Refunded",
  cancelled: "Cancelled",
};

function label(status: string) {
  return statusLabels[status] ?? status.replaceAll("_", " ");
}

function date(value: string) {
  return new Intl.DateTimeFormat("en-AU", {
    dateStyle: "medium",
    timeZone: "Australia/Sydney",
  }).format(new Date(value.length === 10 ? value + "T12:00:00+10:00" : value));
}

function amount(cents: number) {
  return new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(cents / 100);
}

function RevenueTotals({ title, revenue }: { title: string; revenue: Revenue }) {
  return (
    <section>
      <h2>{title}</h2>
      <dl className={styles.details}>
        <div><dt>Collected</dt><dd>{amount(revenue.grossCents)} AUD</dd></div>
        <div><dt>Refunded</dt><dd>{amount(revenue.refundedCents)} AUD</dd></div>
        <div><dt>Net receipts</dt><dd>{amount(revenue.netCents)} AUD</dd></div>
      </dl>
    </section>
  );
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Please try again.";
}

function OrderActions({ order, submit, busy }: {
  order: Order;
  submit: (values: Record<string, string>) => Promise<void>;
  busy: boolean;
}) {
  const canStart = order.status === "queued";
  const canActivate = order.status === "provisioning";
  const candidates = order.machine_candidates ?? [];
  const canRefund = ["queued", "provisioning", "active", "delivered", "refund_pending"].includes(order.status);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const action = button?.value;
    if (!action) return;
    if (action === "refund" && !window.confirm("Request a full refund for this order? Member access will be revoked when the refund succeeds.")) return;
    const data = new FormData(form);
    const payload: Record<string, string> = { orderId: order.id, action };
    if (action === "activate") {
      payload.machineId = String(data.get("machineId") || "").trim();
      if (!payload.machineId) {
        const machine = form.elements.namedItem("machineId");
        if (machine instanceof HTMLSelectElement) {
          machine.setCustomValidity("Choose a machine to activate.");
          machine.reportValidity();
          machine.setCustomValidity("");
        }
        return;
      }
      if (!window.confirm("Activate this workspace and start the founding access period?")) return;
    }
    if (action === "note") {
      payload.note = String(data.get("note") || "").trim();
      const estimate = String(data.get("deliveryDate") || "");
      if (estimate) payload.deliveryDate = estimate;
    }
    void submit(payload);
  }

  return (
    <form className={styles.actions} onSubmit={handleSubmit}>
      <label>Customer update<textarea name="note" defaultValue={order.support_note || ""} maxLength={2000} /></label>
      <label>Delivery estimate<input name="deliveryDate" type="date" defaultValue={order.estimated_delivery?.slice(0, 10)} /></label>
      <button type="submit" value="note" className={styles.action} disabled={busy}>Save customer update</button>
      {canStart && <button type="submit" value="start" className={styles.action} disabled={busy}>Start setup</button>}
      {canActivate && <>
        {candidates.length ? <>
          <label>Customer’s machine
            <select name="machineId" defaultValue={candidates.length === 1 ? candidates[0].id : ""}>
              <option value="" disabled>Choose a machine</option>
              {candidates.map((machine) => <option value={machine.id} key={machine.id}>{machine.title} ({machine.slug})</option>)}
            </select>
          </label>
          <button type="submit" value="activate" className={styles.action} disabled={busy}>Activate machine</button>
        </> : <p>Ask the customer to save a machine draft to their account before activation.</p>}
      </>}
      {canRefund && <button type="submit" value="refund" className={styles.action} disabled={busy}>Request refund</button>}
    </form>
  );
}

export default function FoundersWorkspace({ admin = false }: { admin?: boolean }) {
  const session = useCustomerSession(admin ? "/founders/admin" : "/founders/dashboard");
  const { request, key, status } = session;
  const endpoint = admin ? "/api/founders/admin" : "/api/founders/account";
  const [result, setResult] = useState<{ key: string; data?: Workspace; error?: string }>();
  const [refresh, setRefresh] = useState(0);
  const [loadedRefresh, setLoadedRefresh] = useState(-1);
  const [search, setSearch] = useState({ key: "", value: "" });
  const [action, setAction] = useState<{ key: string; busy?: boolean; error?: string; message?: string }>();

  useEffect(() => {
    if (status !== "ready") return;
    const controller = new AbortController();
    void request<Workspace>(endpoint, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult({ key, data });
          setLoadedRefresh(refresh);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted && error?.name !== "AbortError") {
          setResult({ key, error: errorMessage(error) });
          setLoadedRefresh(refresh);
        }
      });
    return () => controller.abort();
  }, [endpoint, key, refresh, request, status]);

  const visible = status === "ready" && result?.key === key ? result : undefined;
  const feedback = status === "ready" && action?.key === key ? action : undefined;

  async function update(values: Record<string, string>) {
    setAction({ key, busy: true });
    try {
      await request(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      setAction({ key, message: values.action === "cancel-reservation" ? "Reservation cancelled." : "Order updated." });
      setRefresh((value) => value + 1);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setAction({ key, error: errorMessage(error) });
      }
    }
  }

  async function download(file: Download) {
    setAction({ key, busy: true });
    try {
      const query = new URLSearchParams({ orderId: file.order_id, assetId: file.id });
      const { url } = await request<{ url: string }>(`/api/founders/download?${query}`);
      window.location.assign(url);
      setAction({ key });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setAction({ key, error: errorMessage(error) });
      }
    }
  }

  const data = visible?.data;
  const searchText = search.key === key ? search.value : "";
  const query = searchText.trim().toLowerCase();
  const matches = (record: Reservation) => !query ||
    [record.id, record.email, packageLabel(record.package_id), label(record.status)]
      .some((value) => value?.toLowerCase().includes(query));
  const orders = data?.orders.filter(matches) ?? [];
  const reservations = data?.reservations.filter(matches) ?? [];

  return (
    <PortalFrame founders email={session.email} logout={() => void session.logout()} loggingOut={session.loggingOut}>
      <header>
        <h1>{admin ? "Founding members administration" : "Founding member dashboard"}</h1>
        <p>{admin ? "Manage setup, refunds and delivery updates." : "Track your reservation, machine setup and digital downloads."}</p>
        <Link href="/founders">View the Founding Members Program</Link>
        {visible?.data && <div className={styles.actions}>
          <button type="button" className={styles.action} disabled={loadedRefresh !== refresh || feedback?.busy}
            onClick={() => setRefresh((value) => value + 1)}>
            {loadedRefresh === refresh ? "Refresh status" : "Refreshing…"}
          </button>
        </div>}
      </header>
      {session.logoutError && <ErrorPanel message={session.logoutError} retry={() => void session.logout()} />}
      {status === "unavailable" ? <ErrorPanel message={session.error} retry={() => window.location.reload()} /> :
        visible?.error ? <ErrorPanel message={visible.error} retry={() => setRefresh((value) => value + 1)} /> :
        !data ? <LoadingPanel /> : <>
          {feedback?.error && <ErrorPanel message={feedback.error} />}
          {feedback?.message && <p role="status">{feedback.message}</p>}
          {data.revenue && <RevenueTotals title="Live revenue" revenue={data.revenue} />}
          {data.testRevenue && <RevenueTotals title="Sandbox transactions" revenue={data.testRevenue} />}
          {admin && <div className={styles.actions}>
            <label>Filter loaded records
              <input type="search" placeholder="Email, reference, package or status" value={searchText}
                onChange={(event) => setSearch({ key, value: event.target.value })} />
            </label>
          </div>}
          <h2>{admin ? "Orders and provisioning" : "Your orders"}</h2>
          {!orders.length && <p>{query ? "No matching orders." : "No orders to show yet."}</p>}
          <div className={styles.records}>
            {orders.map((order) => (
              <article className={styles.record} key={order.id}>
                <h3>{packageLabel(order.package_id)}</h3>
                <p className={styles.status}>{order.status === "active" && order.access_ends_at && Date.parse(order.access_ends_at) <= Date.now() ? "Access ended" : label(order.status)}</p>
                <dl className={styles.details}>
                  {admin && <div><dt>Payment environment</dt><dd>{order.mode === "test" ? "Sandbox" : "Live"}</dd></div>}
                  {order.email && <div><dt>Customer</dt><dd>{order.email}</dd></div>}
                  <div><dt>Order reference</dt><dd>{order.id}</dd></div>
                  <div><dt>Order amount</dt><dd>{amount(order.amount_cents)} AUD</dd></div>
                  {order.refunded_cents > 0 && <div><dt>Amount refunded</dt><dd>{amount(order.refunded_cents)} AUD</dd></div>}
                  {order.estimated_delivery && order.package_id !== "launch-kit" && <div><dt>Estimated delivery</dt><dd>{date(order.estimated_delivery)}</dd></div>}
                  {order.activated_at && <div><dt>Activated</dt><dd>{date(order.activated_at)}</dd></div>}
                  {order.access_ends_at && <div><dt>Access ends</dt><dd>{date(order.access_ends_at)}</dd></div>}
                  {order.activated_at && order.ai_allowance !== null && <div><dt>AI allowance (requests)</dt><dd>{order.ai_allowance.toLocaleString("en-AU")}</dd></div>}
                  {order.activated_at && order.storage_allowance_bytes !== null && <div><dt>Private product storage</dt><dd>{(order.storage_allowance_bytes / 1_000_000).toLocaleString("en-AU")} MB</dd></div>}
                </dl>
                {order.support_note && <p>{order.support_note}</p>}
                {!admin && ["queued", "provisioning"].includes(order.status) && <p>
                  <Link href="/onboarding?founders=1">Prepare your machine draft</Link>
                  {order.package_id === "partner" && <> · <Link href="/contact?service=support">Arrange assisted setup and consultation</Link></>}
                </p>}
                {order.machine_slug && order.status === "active" && order.access_ends_at && Date.parse(order.access_ends_at) > Date.now() && <p><Link href="/owner/dashboard">Open your machine workspace</Link></p>}
                <div className={styles.actions}>
                  {data.downloads?.filter((file) => file.order_id === order.id).map((file) => (
                    <button key={file.id} type="button" className={styles.action} disabled={feedback?.busy} onClick={() => void download(file)}>
                      Download {file.filename} (version {file.version})
                    </button>
                  ))}
                </div>
                {admin && <OrderActions key={`${order.id}:${order.status}:${order.estimated_delivery}:${order.support_note}`} order={order} submit={update} busy={Boolean(feedback?.busy)} />}
              </article>
            ))}
          </div>
          <h2>{admin ? "Reservations" : "Your reservations"}</h2>
          {!reservations.length && <p>{query ? "No matching reservations." : "No reservations to show yet."}</p>}
          <div className={styles.records}>
            {reservations.map((reservation) => (
              <article className={styles.record} key={reservation.id}>
                <h3>{packageLabel(reservation.package_id)}</h3>
                <p className={styles.status}>{label(reservation.status)}</p>
                <p>Reserved {date(reservation.created_at)}{reservation.email ? ` · ${reservation.email}` : ""}</p>
                {admin && reservation.status === "reserved" &&
                  <button type="button" className={styles.action} disabled={feedback?.busy} onClick={() => {
                    if (window.confirm("Cancel this free reservation and return the place to inventory?")) {
                      void update({ action: "cancel-reservation", reservationId: reservation.id });
                    }
                  }}>Cancel reservation</button>}
              </article>
            ))}
          </div>
          <Link href="/contact?service=support">Contact CQA support</Link>
        </>}
    </PortalFrame>
  );
}
