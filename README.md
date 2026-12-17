# Pink Rose Cafe

Pink Rose Cafe is a Next.js product catalogue for handmade cookies, connected to Supabase and deployed on Cloudflare Workers through vinext.

**Current public sales model:** the website is a read-only catalogue. It does not accept web orders, basket submissions, event enquiry forms or online payments. Product, availability, price, delivery and payment terms are confirmed individually through WhatsApp. Payment is by EFT/bank transfer after confirmation.

## Public routes

- `/` — homepage catalogue
- `/kurabiyeler` and `/kurabiyeler/[slug]` — product catalogue and product information
- `/kampanya/vestel` — public Vestel catalogue and campaign pricing
- `/kutlama-etkinlik` — event and bulk product information; contact is via WhatsApp
- `/hikayemiz`, `/sss`, `/iletisim`
- `/yasal/*` — privacy, KVKK, cookies, delivery/payment, cancellation, pre-information, distance sales, commercial messages and terms
- `/kutunu-olustur` — permanent redirect to `/kurabiyeler`

The public endpoints `POST /api/orders`, `POST /api/inquiries` and the legacy storefront analytics endpoint return HTTP 410. Historical order tracking pages may still exist for previously created records, but the public site does not create new web orders.

## Stack and data

- Next.js / React / TypeScript
- Supabase Postgres, Auth and private Storage
- Cloudflare Workers hosting through vinext
- GitHub Actions for type-checking, tests, production build, CodeQL and the manual backup workflow

The Supabase project uses the `public.records` table for catalogue, campaign and settings data, with separate tables for historical orders, admin users and rate limits. Row-level security is enabled; public client policies are intentionally absent. Server-side data access uses the Supabase secret/service-role key. Never expose that key through a `NEXT_PUBLIC_*` variable or commit it to Git.

The current Supabase project is on the Free plan. Confirm the correct project and environment before running any database migration or destructive operation. Set PINKROSE_LEGAL_NAME as a Cloudflare Production build secret to the exact natural-person name shown on the tax-exemption certificate; it is bound as a Worker secret and rendered on the public KVKK notice. Do not set or publish the residential address in this variable.

## Local development

Requirements: Node.js 22.13 or newer.

```bash
npm ci
# Copy .env.example to .env.local and fill the values securely.
npm run dev
```

Useful checks:

```bash
npm run typecheck
npm test
npm run build
python3 tests/migration-smoke.py
```

The migration smoke test uses an isolated fake Supabase service; it does not create production orders or accounts.

## Catalogue and product data

Product names, descriptions, prices, stock/active status, campaign settings, weights and calories are read from Supabase. The admin panel remains the source of truth for panel-managed catalogue data.

Product-specific allergen declarations are maintained in the product records in Turkish and English. The site states the known cross-contact risk caused by shared production areas and equipment. The allergen list is based on the currently supplied recipes and supplier information; it is not a substitute for a complete ingredient declaration.

The current product text is intentionally labelled as a flavour overview, not a full ingredient list. Full recipes for homemade fillings and exact package/SKU label statements still need to be checked before the site or packaging is represented as having a final legally verified ingredient declaration.

The seven owner-confirmed original-cookie calorie values are stored exactly (not rounded to tens): Gülpembe 565, Aşk Dediğin 490, Kara Sevda 463, İnci Tanem 506, Şah Mat 573, Fındık Kıran 618 and Kıtırtı 573 kcal. Nutrition is marked approximate where recipe weight/filling can vary.

## WhatsApp sales process

Before accepting a remote consumer order or payment, send the consumer a written pre-contract disclosure through WhatsApp (or another durable medium) with:

- Seller's official identity and the legally required tax identity details
- Consumer-facing full address and contact information
- Product, variant, quantity and essential characteristics
- All-inclusive total price, discounts and delivery charges
- Delivery point/address, date and time window
- Payment method and the account-holder information
- The withdrawal right or the specific statutory exception applicable to that order
- Complaint and consumer-remedy information

Keep the disclosure and the customer's acceptance. Do not publish a residential address on the public catalogue; disclose the legally required address directly before contract formation. Use the internal checklist and message template in `docs/whatsapp-precontract-template.md`. Do not use a blanket “no returns” statement: withdrawal-right exceptions depend on the specific product and order conditions.

The Ministry of Trade explains that transactions through social media or short messages can be distance contracts when the statutory conditions are met. Its ETBİS FAQ also states that contracts carried out exclusively through individual direct communication tools (such as phone, email or SMS) are outside the relevant ETBİS registration/reporting scope. Reassess if the website starts accepting online orders or payments. These ETBİS rules do not remove consumer-law obligations that may apply to WhatsApp sales.

Internal open items are tracked in `docs/compliance-readiness.md`.

## Security and operational checks

- Supabase Security Advisor currently reports leaked-password protection as disabled. Review Supabase Auth password security settings and enable the protection if available on the current plan.
- RLS-without-policy findings on the public tables are expected for this architecture: direct anon/authenticated access is blocked and the server uses the secret key. Do not add public table policies merely to silence the lint.
- The transitive `semver` dependencies were patched to 6.3.2 and 7.8.6. GitHub Actions `npm audit` subsequently reported 0 vulnerabilities; keep the lockfile audit in CI.
- After each Cloudflare production release, verify the homepage, product listing, representative product pages, Vestel campaign, legal pages, WhatsApp links, `/robots.txt` and `/sitemap.xml` on desktop and mobile.
- Confirm the Cloudflare Workers production build is Ready before treating a GitHub merge as live.

## Backups — not yet operational

The Supabase project is on the Free plan and does not have a daily automatic backup plan. A GitHub Actions workflow exists at `.github/workflows/backup.yml`, but it is manual-only (`workflow_dispatch`); it is not scheduled.

Required GitHub Actions secrets:

- `SUPABASE_DB_URL`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `AWS_BACKUP_ROLE_ARN`
- `AWS_REGION`
- `AWS_S3_BACKUP_BUCKET`

The workflow exports PostgreSQL and the private `product-images` Storage objects, checks S3 Block Public Access and bucket versioning, then uploads with server-side AES-256 encryption. It cannot run until the secrets, AWS OIDC trust and private bucket are configured. No successful backup or isolated restore test has been verified. Configure the secrets directly in GitHub/AWS; never paste them into chat or commit them to source.

After configuration, run the workflow manually, verify both the database dump and Storage objects, and restore into a separate Supabase project. Only then should a schedule and retention policy be enabled.

## Official references

- [Ministry of Trade — Distance contracts](https://tuketici.ticaret.gov.tr/yayinlar/tuketici-bilgi-rehberi/mesafeli-sozlesmeler-hakkinda-bilgilendirme)
- [Ministry of Trade — Electronic commerce / ETBİS FAQ](https://ticaret.gov.tr/ic-ticaret/sikca-sorulan-sorular/elektronik-ticaret)
- [Supabase — Database backups](https://supabase.com/docs/guides/platform/backups)
- [Supabase — Password security](https://supabase.com/docs/guides/auth/password-security)
- [KVKK — International data transfers](https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim)
