import "server-only";
import type Stripe from "stripe";
import { getStripeClient } from "@/lib/stripe";
import { getCqaSupabaseAdmin } from "@/lib/cqa-supabase-admin";
import { isCqaDigitalCheckoutAllowed } from "@/lib/cqa-launch-gate";
import {
  FoundersError, foundersCheckoutMode, foundersPaymentConfiguration,
  isFoundersKitStoragePrivate, loadFoundersPublic
} from "@/lib/cqa-founders";
import { findFoundingPackage, foundingDisclosureVersion } from "@/lib/cqa-founders-config";
import { getCqaSiteUrl } from "@/lib/cqa-site-url";

type Purchase = {
  id: string;
  package_id: string;
  user_id: string;
  email: string;
  mode: "test" | "live";
  status: string;
  amount_cents: number;
  currency: string;
  stripe_session_id: string | null;
  stripe_payment_intent_id: string | null;
  stripe_payment_method_configuration: string;
  checkout_return_origin: string;
  created_at: string;
  estimated_delivery: string;
};

function stripeId(value: string | { id: string } | null | undefined) {
  return typeof value === "string" ? value : value?.id || null;
}

async function applySession(
  purchase: Purchase, session: Stripe.Checkout.Session,
  action: "bind" | "awaiting" | "paid" | "expire" | "refund" | "partial_refund",
  refundedCents?: number
) {
  if (session.metadata?.foundersOrderId !== purchase.id || session.metadata?.foundersPackageId !== purchase.package_id ||
    session.client_reference_id !== purchase.user_id || session.mode !== "payment" || session.livemode !== (purchase.mode === "live") ||
    session.amount_total !== purchase.amount_cents || session.currency !== purchase.currency) {
    throw new Error("Stripe session does not match the founding order.");
  }
  const db = getCqaSupabaseAdmin();
  const { error } = await db.rpc("cqa_founders_apply_checkout", {
    p_order_id: purchase.id,
    p_session_id: session.id,
    p_payment_intent_id: stripeId(session.payment_intent),
    p_mode: purchase.mode,
    p_amount_cents: session.amount_total,
    p_currency: session.currency,
    p_action: action,
    ...(refundedCents !== undefined ? { p_refunded_cents: refundedCents } : {})
  });
  if (error) throw error;
}

async function loadPurchase(id: string): Promise<Purchase> {
  const { data, error } = await getCqaSupabaseAdmin().from("cqa_founders_orders").select(
    "id,package_id,user_id,email,mode,status,amount_cents,currency,stripe_session_id,stripe_payment_intent_id,created_at,estimated_delivery,stripe_payment_method_configuration,checkout_return_origin"
  ).eq("id", id).single();
  if (error) throw error;
  return data as Purchase;
}

export async function createFoundersCheckout(
  req: Request, user: { id: string; email: string }, offer: NonNullable<ReturnType<typeof findFoundingPackage>>,
  estimate: string
) {
  const mode = foundersCheckoutMode();
  if (!mode) throw new FoundersError(409, "Paid checkout is paused. You can reserve a founding place for free.");
  const publicOffer = (await loadFoundersPublic()).packages.find((entry) => entry.id === offer.id);
  if (!publicOffer?.checkoutEnabled) throw new FoundersError(409, "This checkout is paused while delivery is being verified.");
  if (offer.id !== "launch-kit" && estimate !== publicOffer.estimatedDelivery) {
    throw new FoundersError(409, "The delivery estimate changed. Refresh the package details before continuing.");
  }
  if (offer.id === "launch-kit" && (!isCqaDigitalCheckoutAllowed() || !await isFoundersKitStoragePrivate())) {
    throw new FoundersError(409, "The verified Launch Kit is unavailable.");
  }

  const stripe = getStripeClient();
  const db = getCqaSupabaseAdmin();
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data, error } = await db.rpc("cqa_founders_hold", {
      p_package_id: offer.id,
      p_user_id: user.id,
      p_email: user.email,
      p_mode: mode,
      p_disclosure: foundingDisclosureVersion,
      p_origin: getCqaSiteUrl(req),
      p_payment_method_configuration: foundersPaymentConfiguration(),
      ...(offer.id !== "launch-kit" ? { p_estimated_delivery: estimate } : {})
    });
    if (error) {
      if (error.code === "P0001") throw new FoundersError(409, error.message);
      throw error;
    }
    const purchase = data as Purchase;
    if (purchase.amount_cents !== offer.amountCents || purchase.currency !== "aud") {
      throw new FoundersError(409, "The package price changed. Refresh the package details before continuing.");
    }

    let session: Stripe.Checkout.Session;
    if (purchase.stripe_session_id) {
      session = await stripe.checkout.sessions.retrieve(purchase.stripe_session_id);
    } else {
      const expiresAt = Math.floor(Date.parse(purchase.created_at) / 1000) + 7200;
      if (expiresAt - Date.now() / 1000 < 1800) {
        throw new FoundersError(409, "An earlier checkout is still being reconciled. Please contact CQA for help.");
      }
      const metadata = { foundersOrderId: purchase.id, foundersPackageId: offer.id };
      session = await stripe.checkout.sessions.create({
        mode: "payment",
        client_reference_id: user.id,
        customer_email: purchase.email,
        expires_at: expiresAt,
        payment_method_configuration: purchase.stripe_payment_method_configuration,
        success_url: purchase.checkout_return_origin + "/founders/dashboard?checkout=complete",
        cancel_url: purchase.checkout_return_origin + "/founders?checkout=cancel",
        metadata,
        payment_intent_data: { metadata },
        line_items: [{ quantity: 1, price_data: {
          currency: "aud", unit_amount: purchase.amount_cents,
          product_data: {
            name: offer.id === "launch-kit" ? offer.name : `CQA Founding Members — ${offer.name}`,
            description: offer.id === "launch-kit" ? "Versioned private download after payment." :
              `Paid preorder. Estimated delivery ${purchase.estimated_delivery}. ${offer.months} months of access starts at activation.`
          }
        } }]
      }, { idempotencyKey: `cqa-founders-checkout/${purchase.id}` });
    }

    if (session.status === "expired") {
      await applySession(purchase, session, "expire");
      continue;
    }
    await applySession(purchase, session, "bind");
    if (session.status !== "open" || !session.url) {
      throw new FoundersError(409, "Your payment is already being processed. Check your founders dashboard for updates.");
    }
    return session.url;
  }
  throw new FoundersError(409, "This checkout expired. Please try again.");
}

function expandedCharge(intent: Stripe.PaymentIntent | string | null) {
  return intent && typeof intent !== "string" && typeof intent.latest_charge !== "string" ? intent.latest_charge : null;
}

async function applyCurrentPayment(purchase: Purchase, session: Stripe.Checkout.Session) {
  const charge = expandedCharge(session.payment_intent);
  if (!charge || !charge.paid || charge.currency !== purchase.currency || charge.amount_captured !== purchase.amount_cents) {
    throw new Error("The founding payment is not confirmed by Stripe.");
  }
  if (charge.refunded) {
    await applySession(purchase, session, "refund");
    return;
  }
  await applySession(purchase, session, "paid");
  if (charge.amount_refunded > 0) await applySession(purchase, session, "partial_refund", charge.amount_refunded);
}

async function refundFoundersPurchase(purchase: Purchase, intent: Stripe.PaymentIntent) {
  if (intent.metadata?.foundersOrderId !== purchase.id || intent.metadata?.foundersPackageId !== purchase.package_id ||
    intent.livemode !== (purchase.mode === "live") || intent.currency !== purchase.currency || intent.amount_received !== purchase.amount_cents) {
    throw new Error("Stripe payment does not match the founding order.");
  }
  const stripe = getStripeClient();
  const checkoutId = purchase.stripe_session_id || (await stripe.checkout.sessions.list({ payment_intent: intent.id, limit: 1 })).data[0]?.id;
  if (!checkoutId) throw new Error("Could not locate the founding Checkout Session.");
  const session = await stripe.checkout.sessions.retrieve(checkoutId, { expand: ["payment_intent.latest_charge"] });
  await applyCurrentPayment(purchase, session);
}

export async function handleCqaFoundersStripeEvent(event: Stripe.Event) {
  if (event.account) return false;
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "checkout.session.async_payment_failed":
    case "checkout.session.expired": {
      const delivered = event.data.object;
      const orderId = delivered.metadata?.foundersOrderId;
      if (!orderId) return false;
      const purchase = await loadPurchase(orderId);
      // Current payment state handles reversed webhook arrival and late retries.
      const session = await getStripeClient().checkout.sessions.retrieve(delivered.id, { expand: ["payment_intent.latest_charge"] });
      if (session.payment_status === "paid") await applyCurrentPayment(purchase, session);
      else if (session.status === "expired" || event.type === "checkout.session.async_payment_failed") {
        await applySession(purchase, session, "expire");
      } else await applySession(purchase, session, "awaiting");
      return true;
    }
    case "charge.refunded": {
      const charge = event.data.object;
      const paymentId = stripeId(charge.payment_intent);
      if (!paymentId || !charge.metadata?.foundersOrderId) return false;
      const intent = await getStripeClient().paymentIntents.retrieve(paymentId);
      if (!intent.metadata?.foundersOrderId) throw new Error("Founders refund metadata is unavailable.");
      await refundFoundersPurchase(await loadPurchase(intent.metadata.foundersOrderId), intent);
      return true;
    }
    default:
      return false;
  }
}

export async function requestFoundersRefund(orderId: string) {
  const purchase = await loadPurchase(orderId);
  if (purchase.status === "refunded") return;
  if (!purchase.stripe_payment_intent_id || !purchase.stripe_session_id) throw new FoundersError(409, "No payment is attached to this order.");
  if ((purchase.mode === "live") !== /^(?:sk|rk|rkcs)_live_/.test(process.env.STRIPE_SECRET_KEY || "")) {
    throw new FoundersError(409, "Stripe is not configured for this order's payment mode.");
  }

  const stripe = getStripeClient();
  const intent = await stripe.paymentIntents.retrieve(purchase.stripe_payment_intent_id, { expand: ["latest_charge"] });
  if (intent.metadata?.foundersOrderId !== orderId || intent.metadata?.foundersPackageId !== purchase.package_id ||
    intent.livemode !== (purchase.mode === "live") || intent.currency !== purchase.currency || intent.amount_received !== purchase.amount_cents) {
    throw new Error("Stripe payment does not match this founders refund.");
  }
  const charge = expandedCharge(intent);
  if (!charge || charge.amount_captured !== purchase.amount_cents) throw new Error("Stripe charge does not match this founders refund.");
  if (charge.refunded) {
    await refundFoundersPurchase(purchase, intent);
    return;
  }

  const db = getCqaSupabaseAdmin();
  const { error } = await db.rpc("cqa_founders_work_order", { p_order_id: orderId, p_action: "refund" });
  if (error) {
    if (error.code === "P0001") throw new FoundersError(409, error.message);
    throw error;
  }
  const refund = await stripe.refunds.create({
    payment_intent: intent.id,
    metadata: { foundersOrderId: orderId }
  }, { idempotencyKey: `cqa-founders-refund/${orderId}` });
  const saved = await db.from("cqa_founders_orders").update({ stripe_refund_id: refund.id }).eq("id", orderId);
  if (saved.error) throw saved.error;
  if (refund.status === "succeeded") await refundFoundersPurchase(purchase, intent);
  if (refund.status === "failed" || refund.status === "canceled") {
    throw new FoundersError(409, "Stripe did not complete the refund. Review the payment in Stripe before retrying.");
  }
}

// Recover Checkout sessions created just before an interrupted request and
// expire abandoned holds only after the session creation window has closed.
export async function reconcileFoundersCheckout() {
  const key = process.env.STRIPE_SECRET_KEY || "";
  const mode = /^(?:sk|rk|rkcs)_live_/.test(key) ? "live" :
    /^(?:sk|rk|rkcs)_test_/.test(key) ? "test" : null;
  if (!mode) return { processed: 0 };
  const db = getCqaSupabaseAdmin();
  const pending = await db.from("cqa_founders_orders").select("id")
    .eq("mode", mode).eq("status", "checkout_pending").is("stripe_session_id", null)
    .lte("created_at", new Date(Date.now() - 130 * 60_000).toISOString())
    .order("created_at", { ascending: true }).limit(10);
  if (pending.error) throw pending.error;
  const stripe = getStripeClient();
  let processed = 0;
  for (const entry of pending.data) {
    const purchase = await loadPurchase(entry.id);
    if (purchase.status !== "checkout_pending" || purchase.stripe_session_id) continue;
    const created = Math.floor(Date.parse(purchase.created_at) / 1000);
    let sessionId: string | undefined;
    for await (const session of stripe.checkout.sessions.list({
      created: { gte: created - 300, lte: created + 7200 }, limit: 100
    })) {
      if (session.metadata?.foundersOrderId !== purchase.id) continue;
      sessionId = session.id;
      break;
    }
    if (sessionId) {
      const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["payment_intent.latest_charge"] });
      if (session.payment_status === "paid") await applyCurrentPayment(purchase, session);
      else await applySession(purchase, session, session.status === "expired" ? "expire" : "awaiting");
    } else {
      const { error } = await db.rpc("cqa_founders_release_unbound", { p_order_id: purchase.id });
      if (error) throw error;
    }
    processed++;
  }
  return { processed };
}
