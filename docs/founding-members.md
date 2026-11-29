# CQA Founding Members Program

Use `/founders` for the public offer, `/founders/dashboard` for members and `/founders/admin` for authorised staff. The program uses the existing CQA customer identity, Stripe webhook and CQA mail sender. The previous founding-customer enquiry remains available.

| Package | One-time price | Access | Places |
| --- | ---: | --- | ---: |
| Starter | AUD 79 | 3 months | 25 |
| Growth | AUD 149 | 6 months | 10 |
| Partner | AUD 599 | 12 months, assisted setup and one 60-minute consultation | 5 |
| CQA Digital Business Launch Kit | AUD 29 | Versioned digital download | — |

## Configuration

- Leave `CQA_FOUNDERS_CHECKOUT_MODE` unset for free reservations. An account is required so members can track their place. A reservation doesn't create a charge or start an access period.
- Set `CQA_FOUNDERS_KICKSTARTER_URL` when there is an official campaign page.
- Assign platform support staff the trusted Supabase `app_metadata.role` value `admin` and add their Supabase user IDs to `CQA_FOUNDERS_ADMIN_USER_IDS`.
- Set `estimated_delivery`, `ai_allowance` (requests across the access period) and `storage_allowance_bytes` (private product files across the access period) for the three machine offers in `cqa_founders_packages`. The allowances are copied to each order at checkout.
- Staff move paid machine orders from queued to provisioning. The customer can save a machine draft from their dashboard. Staff then attach the verified customer-owned workspace and activate it to start the access period. The customer can configure Stripe Connect and publish through the existing machine workflow.
- Upload each completed kit to a distinct versioned path under `launch-kit/` in the private `cqa-founders-private` bucket. Verify the delivered file and record its SHA-256 digest, object path, filename, version and `verified_at` in `cqa_founders_assets` before setting `enabled`. Keep objects from prior sold versions available to entitled buyers.
- Use a separate Stripe sandbox and non-production database to verify the payment flow. Use the current CQA Stripe webhook and subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired` and `charge.refunded` in addition to the events required by existing flows. Configure the dedicated Stripe payment method configuration ID in `CQA_FOUNDERS_PAYMENT_METHOD_CONFIGURATION_ID`.
- Keep the existing Stripe webhook, Supabase server and email credentials in the environment's secret store. The existing automation cron sends queued member emails, reconciles abandoned Stripe holds and returns ended founder-only storefronts to review. Checkout and allowances stop granting access as soon as the access window ends or a refund is processed.

## Release verification

Before enabling live checkout, capture evidence for each of these scenarios against the release candidate.

1. Each package charges the advertised AUD amount once. Duplicate and simultaneous attempts respect capacity. Checkout abandonment releases eligible holds.
2. Payment confirmation creates one paid order and one fulfilment workflow despite repeated Stripe events. Unpaid events provide no access.
3. The customer can track the estimate and setup progress. Activation attaches a machine owned by that customer, starts the correct access window and sends onboarding mail.
4. The completed kit opens from a private, short-lived download link for the entitled buyer. Other accounts and unauthenticated requests cannot access the file.
5. A successful refund revokes the appropriate purchase-specific access. Retried and out-of-order events preserve the refund state.
6. Support staff can view revenue, manage fulfilment and communicate delivery changes. A regular customer or tenant owner cannot access the admin API.

Record an evidence reference and verification timestamps for checkout, fulfilment, downloads, refunds and delivery in the matching `test` or `live` row of `cqa_founders_readiness`. Keep live mode disabled until all live readiness requirements and the existing CQA launch gates are satisfied. Keep the preorder disclosure and estimates aligned with the fulfilment schedule. Production release requires approval.
