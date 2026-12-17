# Pink Rose Cafe — launch and compliance readiness

This is an internal operating checklist, not a legal opinion. It distinguishes implemented website controls from matters that require business records, supplier labels, account configuration or professional review.

## Implemented in the catalogue

- Public site pages are read-only product/campaign catalogue pages. Web basket, online order, online payment and event enquiry submission are disabled.
- Product and campaign sales are directed to individual WhatsApp communication.
- Product-specific allergen declarations are present in Turkish and English for all 19 product variants. Shared production equipment/area cross-contact risk is stated.
- The seven user-confirmed original-cookie calorie values are stored exactly: Gülpembe 565, Aşk Dediğin 490, Kara Sevda 463, İnci Tanem 506, Şah Mat 573, Fındık Kıran 618, Kıtırtı 573 kcal.
- The current ingredient text is explicitly presented as a flavour overview, not a complete statutory ingredient list.
- Vestel campaign copy says that the site is a catalogue and that product/delivery/total terms are confirmed individually via WhatsApp.
- An operational WhatsApp pre-contract information template is present in docs/whatsapp-precontract-template.md.

## Must be completed before accepting a remote consumer order

- Fill the seller's exact official name/registered identity and any required tax identity information from the exemption certificate.
- Send the seller's consumer-facing full address, contact details, product characteristics, quantity, all-inclusive total, delivery fee, payment method, applicable withdrawal-right information and complaint channels before the consumer accepts the order or pays.
- Keep a copy of the pre-contract disclosure and the consumer's acceptance. Do not publish a residential address on the public catalogue; disclose the legally required address directly before the contract.
- Assess the withdrawal-right rule for each order. Do not use a blanket “no returns” statement. A statutory exception for customised or quickly perishable goods applies only when the specific statutory conditions are met; defective, wrong or non-conforming goods remain subject to consumer rights.
- Determine whether each WhatsApp sale meets all elements of a distance contract. The Ministry explains that social media/short-message transactions can be distance contracts when the seller and consumer are not face-to-face, a remote-marketing system is used and remote communication continues through contract formation.

## Food composition and allergen verification still required

- Obtain the exact package/SKU ingredient and precautionary allergen statements for flour, eggs, white/brown sugars, baking powder, baking soda, Sütaş butter, Callebaut 811, Callebaut W2, Dr. Oetker cocoa, Nutella, Ferrero Rocher, Raffaello and the exact Nesquik product.
- Record full recipes for each homemade fruit/white-chocolate filling, including all ingredients and processing aids. The fruit marmalades use market fruit, sugar and corn starch, but this does not establish a complete ingredient list.
- Confirm the source/label of all remaining ingredients and any “may contain” warnings. Update the product records if any label reveals an additional allergen.
- Do not represent the current flavour summaries as complete ingredient lists. The allergen table is a working declaration based on currently supplied recipe information; final label approval requires complete recipe and package-label verification.
- Confirm the unverified nutrition values for Gönülçelen and Bir Bardak Aşk variants. Current values are marked approximate in the storefront; only the seven original-cookie values above were explicitly confirmed by the owner.

## KVKK, cookies and international processing

- The public KVKK notice must identify the actual natural-person data controller by the exact name required for the business. Set Vercel Production environment variable PINKROSE_LEGAL_NAME to the exact name shown on the exemption certificate; the public KVKK page renders it. The current generic “tax-exemption certificate holder” description is not a substitute for that identity.
- Confirm the data categories, retention periods, access controls, controller/processor roles, sub-processors and data-processing terms for Supabase, Vercel, WhatsApp/Meta and any enabled security provider.
- Verified infrastructure facts: the Supabase organization is on the **Free** plan and the Pink Rose Cafe project's primary region is **EU West (Ireland)**. Supabase's current DPA includes a Turkish controller-to-processor standard-contract path, but says the separately requestable Turkish SCC option is available only where the subscription plan includes it. Do not assume the Free plan includes that option or that a Turkish SCC has been signed; obtain written confirmation from Supabase and a fully executed agreement before relying on it. Supabase DPA: https://supabase.com/legal/customer-resources/data-processing-addendum (Sections 12.3 and Schedule 2, paragraph 5).
- Vercel's current public DPA says it applies to **Pro and Enterprise** customers, identifies primary processing facilities in the United States and allows processing in subprocessor locations worldwide. The Vercel connector did not expose the current team subscription tier, and the published DPA's cross-border schedule does not list a Turkey-specific transfer mechanism. Verify the actual Vercel plan, contractual coverage and written acceptance of a KVKK Article 9 mechanism; do not assume that EU SCCs alone satisfy Turkish law. Vercel DPA: https://vercel.com/legal/dpa.
- WhatsApp's published Business Data Processing Terms apply only where the Business Terms say WhatsApp processes Customer Data as a processor. A direct wa.me chat to an ordinary WhatsApp account must not be assumed to be covered by the WhatsApp Business DPA. Verify whether the receiving number uses WhatsApp Messenger or WhatsApp Business App/API and which contracting entity/terms apply. Terms: https://www.whatsapp.com/legal/business-data-processing-terms.
- **Do not treat the revised public notice as proof that an international transfer is lawful.** Identify the actual destination countries, recipients, roles and transfer parties for each provider; establish the applicable KVKK Article 9 condition and, where required, an appropriate safeguard such as the relevant Turkish standard contract; complete the statutory notification to the Authority within five business days after signature. If no valid Article 9 route exists, do not transfer the relevant personal data through that provider; select a compliant configuration/provider or suspend that data flow.
- Formal KVKK applications: the public Contact page currently publishes no email or postal address. A postal application route can be operated without publishing a residential address, but the actual tebligata-esas address must be supplied to applicants on request and incoming mail must be monitored. WhatsApp is only the channel to request the postal address and procedure, not the formal application method. Maintain intake, identity-verification, response and evidence records; track the statutory response deadline (maximum 30 days).
- The active catalogue code uses local browser storage for the language preference and necessary admin-session cookies; no analytics or advertising pixel was identified in the public catalogue source. If non-essential analytics or marketing tags are added later, implement prior opt-in consent and update the cookie notice before enabling them.

## Security and resilience

- Supabase project is on the Free plan. RLS is enabled and public tables have no direct client policies; server-side access uses the secret key.
- Supabase security advisor currently warns that leaked-password protection is disabled. Enable it in Supabase Auth settings.
- The encrypted S3 backup workflow exists but is manual-only (workflow_dispatch). Configure its GitHub Secrets and AWS OIDC/S3 bucket, run it successfully, verify database and Storage objects, and perform an isolated restore test. No successful backup/restore has been verified yet.
- After every production release, verify the homepage, /kurabiyeler, representative product pages, /kampanya/vestel, /yasal/*, /robots.txt and /sitemap.xml on desktop and mobile.

## ETBİS scope note

The Ministry of Trade's current FAQ states that ETBİS registration/reporting does not apply to providers whose contracts are carried out exclusively through individual direct communication tools such as email, telephone, SMS or similar, and that social-media sellers are not required to register. The catalogue-only site and individual WhatsApp sales flow are designed to remain within that model. Reassess immediately if the site begins accepting online orders/payments or otherwise operates as an electronic-commerce environment. This ETBİS point does not remove consumer-law duties that may apply to WhatsApp distance contracts.

## Explicitly outside the current scope

- ESBİS, chamber registration and food-business registration were deliberately excluded from this website task at the owner's request. Their exclusion here is not a finding that the business is legally exempt. Before expanding production, distribution or sales channels, confirm the applicable requirements with Manisa İl/İlçe Tarım ve Orman Müdürlüğü and the relevant tax/commerce authority.

## Official references

- Ministry of Trade — Distance contracts: https://tuketici.ticaret.gov.tr/yayinlar/tuketici-bilgi-rehberi/mesafeli-sozlesmeler-hakkinda-bilgilendirme
- Ministry of Trade — Electronic commerce FAQ (ETBİS): https://ticaret.gov.tr/ic-ticaret/sikca-sorulan-sorular/elektronik-ticaret
- KVKK — Cookies guide: https://www.kvkk.gov.tr/Icerik/7353/Cerez-Uygulamalari-Hakkinda-Rehber
- KVKK — International data transfers: https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim
