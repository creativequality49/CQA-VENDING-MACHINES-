"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { foundingDisclosureVersion, foundingPackages, type FoundingPackageId } from "@/lib/cqa-founders-config";
import { CustomerRequestError, useCustomerSession } from "@/components/customer/useCustomerSession";
import styles from "./founders.module.css";

type Package = (typeof foundingPackages)[number];
type OfferStatus = {
  id: FoundingPackageId;
  available: number | null;
  estimatedDelivery: string | null;
  checkoutEnabled: boolean;
};
type ProgramStatus = { packages: OfferStatus[]; kickstarterUrl: string | null };
type AccountStatus = {
  reservations: { package_id: FoundingPackageId; status: string }[];
  orders: { package_id: FoundingPackageId; status: string }[];
};

const dateFormatter = new Intl.DateTimeFormat("en-AU", {
  dateStyle: "long",
  timeZone: "Australia/Sydney",
});

function formatDelivery(date: string | null | undefined) {
  if (!date) return null;
  const value = new Date(date);
  return Number.isNaN(value.getTime()) ? null : dateFormatter.format(value);
}

function Offer({
  offer,
  status,
  account,
  existingReservation,
  allowHeldCheckout,
  refresh,
}: {
  offer: Package;
  status: OfferStatus | undefined;
  account: ReturnType<typeof useCustomerSession>;
  existingReservation: boolean;
  allowHeldCheckout: boolean;
  refresh: () => Promise<void>;
}) {
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const kit = offer.id === "launch-kit";
  const date = formatDelivery(status?.estimatedDelivery);
  const checkout = Boolean(status?.checkoutEnabled && (kit || date));
  const soldOut = status?.available === 0;
  const open = Boolean(status && (!soldOut || (checkout && allowHeldCheckout)) && (!kit || checkout));
  const loginPath = `/login?next=${encodeURIComponent(`/founders#${offer.id}`)}`;
  const checkoutLabel = kit ? "Buy the launch kit" : soldOut ? "Continue with held place" : "Continue to Stripe";
  const reservationLabel = kit ? "Coming soon" : soldOut ? "Currently full" : "Reserve free";
  const actionLabel = open && checkout ? checkoutLabel : reservationLabel;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !open) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      const input = new FormData(event.currentTarget);
      const payload = await account.request<{ url?: string }>(checkout ? "/api/founders/checkout" : "/api/founders/reserve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: offer.id,
          ...(checkout ? {
            acceptPreorder: kit || input.has("acceptPreorder"),
            disclosureVersion: foundingDisclosureVersion,
            estimatedDelivery: status?.estimatedDelivery,
          } : {}),
        }),
      });
      if (checkout) {
        if (!payload.url) throw new Error("Stripe checkout is temporarily unavailable. Please try again.");
        window.location.assign(payload.url);
      } else {
        setSaved(true);
        void refresh();
      }
    } catch (failure) {
      if (failure instanceof Error && failure.name === "AbortError") return;
      setError(failure instanceof Error ? failure.message : "Your request could not be completed. Please try again.");
      if (failure instanceof CustomerRequestError && failure.status === 409) void refresh();
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <article id={offer.id} aria-labelledby={`${offer.id}-heading`} className={`${styles.offer} ${offer.id === "growth" ? styles.featured : ""}`}>
      <h3 id={`${offer.id}-heading`}>{offer.name}</h3>
      <div className={styles.price}><strong>${offer.amountCents / 100}</strong><span>AUD</span></div>
      {kit ? (
        <p className={styles.promise}>A separate digital download for getting your business ready to launch.</p>
      ) : (
        <p className={styles.promise}>
          <strong>{offer.months} months of machine access · {offer.places} founding places</strong>
          {offer.assistedSetup && <span>Assisted setup and one {offer.consultationMinutes}-minute consultation</span>}
          <span>{date ? `Estimated delivery ${date}` : "Estimated delivery to be confirmed before paid preorders open."}</span>
        </p>
      )}
      {!kit && typeof status?.available === "number" && (
        <div className={styles.availability}>
          {soldOut ? "All places currently held" : `${status.available} ${status.available === 1 ? "place" : "places"} currently available`}
        </div>
      )}
      {kit && !checkout && <p className={styles.availability}>Available after the downloadable files are complete and verified.</p>}
      <form onSubmit={submit}>
        {(saved || existingReservation) && !checkout ? (
          <p role="status" className={styles.feedback}>Reservation saved. <Link href="/founders/dashboard">Track it in your dashboard</Link>.</p>
        ) : open && account.status === "signed_out" ? (
          <Link href={loginPath} className={styles.primary}>
            {checkout ? soldOut ? "Sign in to claim a held place" : "Sign in to continue" : "Sign in to reserve free"}
          </Link>
        ) : (
          <>
            {open && checkout && !kit && (
              <>
                <p className={styles.feedback}><a href="#preorder-terms">Read the preorder terms</a></p>
                <label className={styles.acceptance}>
                  <input key={status?.estimatedDelivery} name="acceptPreorder" type="checkbox" required />
                  <span>I accept the preorder terms. I am paying now for a machine with estimated delivery on {date}.</span>
                </label>
              </>
            )}
            <button className={styles.primary} type="submit" disabled={!open || pending || account.status !== "ready"}>
              {pending ? "Working…" : actionLabel}
            </button>
          </>
        )}
        {error && <p role="alert" className={styles.error}>{error}</p>}
      </form>
    </article>
  );
}

export default function FoundersOffers() {
  const account = useCustomerSession("/founders#packages", false);
  const { key: accountKey, status: identityStatus, request } = account;
  const [member, setMember] = useState<{ key: string; data: AccountStatus | null }>();
  const [program, setProgram] = useState<ProgramStatus>();
  const [loadError, setLoadError] = useState(false);
  const refresh = useCallback(async (signal?: AbortSignal) => {
    setLoadError(false);
    try {
      const response = await fetch("/api/founders", { cache: "no-store", signal });
      if (!response.ok) throw new Error("Founders status is unavailable");
      const data = await response.json() as ProgramStatus;
      if (!signal?.aborted) setProgram(data);
    } catch {
      if (signal?.aborted) return;
      setProgram(undefined);
      setLoadError(true);
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  useEffect(() => {
    if (identityStatus !== "ready") return;
    const controller = new AbortController();
    void request<AccountStatus>("/api/founders/account", { signal: controller.signal }).then(
      data => { if (!controller.signal.aborted) setMember({ key: accountKey, data }); },
      () => { if (!controller.signal.aborted) setMember({ key: accountKey, data: null }); },
    );
    return () => controller.abort();
  }, [accountKey, identityStatus, request]);

  const snapshot = member?.key === accountKey ? member.data : undefined;
  const kit = foundingPackages.find(offer => offer.id === "launch-kit")!;
  const machineOffers = foundingPackages.filter(offer => offer.id !== "launch-kit");
  const canPay = program?.packages.some(offer => offer.id !== "launch-kit" && offer.checkoutEnabled && formatDelivery(offer.estimatedDelivery));
  return (
    <>
      <section id="packages" className={styles.packages} aria-labelledby="packages-heading">
        <header className={styles.sectionHead}>
          <h2 id="packages-heading">Choose your founding package</h2>
          <p>{canPay ? "Compare access periods and estimated delivery dates before you preorder." : "Reserve a place for free while CQA verifies paid preorder readiness."}</p>
        </header>
        {loadError && (
          <div className={styles.feedback}>
            <p role="alert">Package availability is temporarily unavailable.</p>
            <button type="button" className={styles.secondary} onClick={() => void refresh()}>Check availability again</button>
          </div>
        )}
        {!program && !loadError && <p className={styles.feedback} role="status">Checking package availability…</p>}
        {account.status === "unavailable" && <p className={styles.feedback} role="alert">{account.error}</p>}
        <div className={styles.packageGrid}>
          {machineOffers.map(offer => {
            const reserved = Boolean(snapshot?.reservations.some(item => item.package_id === offer.id && item.status === "reserved"));
            const pendingCheckout = snapshot?.orders.some(item => item.package_id === offer.id && ["checkout_pending", "awaiting_payment"].includes(item.status));
            return (
              <Offer
                key={`${offer.id}:${accountKey}`}
                offer={offer}
                status={program?.packages.find(entry => entry.id === offer.id)}
                account={account}
                existingReservation={reserved}
                allowHeldCheckout={reserved || Boolean(pendingCheckout) || identityStatus === "signed_out" || snapshot === null}
                refresh={refresh}
              />
            );
          })}
        </div>
      </section>

      <div className={styles.extras}>
        <Offer
          key={accountKey}
          offer={kit}
          status={program?.packages.find(entry => entry.id === kit.id)}
          account={account}
          existingReservation={false}
          allowHeldCheckout={false}
          refresh={refresh}
        />
        <section className={styles.campaign} aria-labelledby="kickstarter-heading">
          <h3 id="kickstarter-heading">Follow CQA on Kickstarter</h3>
          <p>The Kickstarter campaign is where CQA will share the project story and launch updates. Founding places offered here are managed in your CQA account.</p>
          {program?.kickstarterUrl ? (
            <a className={styles.secondary} href={program.kickstarterUrl}>View Kickstarter campaign <span aria-hidden="true">↗</span></a>
          ) : (
            <p>The campaign link will appear here when available.</p>
          )}
        </section>
      </div>
    </>
  );
}
