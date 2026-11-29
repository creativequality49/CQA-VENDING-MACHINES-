# Consolidated CQA customer project

The maintained customer application is `creativequality49/CQA-VENDING-MACHINES-`,
deployed as the Vercel project `cqa-vending-machines`. The intended customer
address is https://www.creativequalityaustralia.tech. `/apps` is the shared entry
point; modules retain their own authentication, subscription and ownership checks.

## Application boundaries

| Customer task | Same-application destination | Delivery contract |
| --- | --- | --- |
| Build a storefront | `/owner/setup` | Structured storefront and offer drafts; owner reviews and publishes. |
| Browse vending machines | `/marketplace` | Published merchant offers; availability and checkout checks apply. |
| Manage purchases | `/account` | Verified buyer's orders, service intake, progress and delivery. |
| Retrieve digital purchases | `/marketplace/library` | Paid entitlement and private signed downloads. |
| Manage products | `/owner/products` | Merchant products, pricing, inventory and delivery configuration. |
| Manage fulfilment | `/owner/operations` | Orders, stock holds and merchant dispatch workflow. |
| Use AI workers | `/owner/workers` | Plan-gated enquiry, sales and marketing drafts using business context. |
| Find leads | `/lead-machine` | Access-key and search-provider gated business search. |
| Manage workflows | `/owner/automations` | Durable automation runs; each external service must be connected. |

`/workspace` remains available. `/admin` redirects to the authenticated owner
dashboard; it does not grant a platform administrator role.

One customer application still uses separate supporting services: Supabase for
identity and durable records, Stripe for payments, Resend for notifications,
private R2 for paid assets, and an AI provider or Vercel AI Gateway for generation.
Telephone WebSocket services require a persistent host and are not Vercel request
handlers. Business image/video generation and telephone agents are not presented
as connected features until their provider journeys have been verified.

## Sources retained during consolidation

The Autochat deployment is a separate Vite frontend whose deployed API base is
`http://localhost:5000/api`. It cannot provide a customer backend from that URL.
The CQA AI Creator OS deployment is a separate prototype with no configured
environment variables or deployed API source routes. Neither is an alternative
production backend for the maintained application.

The separate Sites vending storefront uses a D1 database and keyed order links,
with a different identity and fulfilment model. Its old order and download URLs
must remain available until any actual records and ownership have been mapped
and verified. Do not copy its access tokens into Supabase or replace its URLs
with a blanket redirect. Private prototypes and unrelated trading or adult
creator projects retain their existing access boundaries.

## Production database rollout

The customer and merchant fulfilment migrations were applied in order to the
existing production Supabase project after prerequisite and inventory checks:

1. `20261118235214_customer_fulfillment.sql`
   SHA-256 `92b593b9432f95ac75b818a74a1c4f6019d9985fd8dd0076d997c87ffbdd67cd`.
2. `20261121040553_merchant_product_fulfillment.sql`
   SHA-256 `1f75d6e837db4524e6d37e31656c5ab01de1566a67ce92e5c26a9a6df2a69c3a`.

Independent read-only acceptance confirmed five tables with RLS and owner-scoped
reads, nine server-only business RPCs, three enabled merchant triggers, required
columns and indexes. The stock check intentionally remains `NOT VALID` as defined
by the migration; preflight found no invalid existing stock. Supabase assigns its
own applied migration versions; consult remote migration history before applying
either source file again. The merchant migration is not replay-idempotent.

Rollback retains additive tables, columns, ownership bindings, orders and stock
reservations. Hold payments and restore a reviewed application deployment; do not
drop customer data or release stock reservations based only on timestamps.

## Configuration and release checks

Configure secrets directly in the selected Vercel project's environment settings.
Never copy protected values into source, chat, reports or browser code.

- Supabase: matching public URL/key and privileged server credential.
- Stripe: environment-specific secret key, platform and Connect signing secrets,
  and the correct recurring platform Price IDs. Merchant offers and one-time
  service products use separate purchase contracts; their IDs are not interchangeable.
- Email: `RESEND_API_KEY` and `CQA_EMAIL_FROM` (or automation sender override),
  with a verified sending domain.
- Private delivery: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`,
  `R2_BUCKET`; bucket privacy and genuine object reads require separate evidence.
- AI: provider access or working Gateway OIDC, model access and available credits.
- Supabase Auth: canonical production callback and exact isolated Preview origin
  allowed; account confirmation and password reset must return to the right host.

`/api/health` reports required module schemas and configuration without returning
customer records. Its configuration flags never certify actual provider access,
successful payments, delivered email or downloaded files. Checkout release holds
stay closed until the final candidate has genuine integration evidence.

Run `node scripts/cqa-engineer/checks.mjs` for local regression, type, lint and
build checks. For genuine acceptance, use isolated confirmed owner/buyer/outsider
accounts, a private test asset and Stripe sandbox with a notification sink:

1. Sign up, confirm and sign in on the candidate host.
2. Create checkout, pay in sandbox and receive a signature-verified webhook.
3. Verify one durable paid order/entitlement, workspace access and delivered output.
4. Verify a failed webhook retries successfully and replay creates no duplicate access.
5. Download the entitled file; reject unauthenticated and other-customer access.
6. Verify full refund/cancellation revokes new access and preserves audit history.
7. Verify notifications arrive and signed URLs expire. Existing URLs can retain
   their documented 600-second lifetime after refund.

Publish the tested commit to the intended Git branch, stage a production build
using production settings without assigning domains, verify it, then promote
that exact build. A mocked provider test, successful compilation or green
configuration check does not satisfy these customer acceptance steps.
