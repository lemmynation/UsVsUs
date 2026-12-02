# C. Business readiness

Not legal or tax advice. Fees and steps marked ❓ change often: confirm with DTI, your city hall and your
BIR Revenue District Office (RDO). Placeholders are in `[BRACKETS]`.

## 1. What changed on 27 November 2026 (PayMongo)

Verified today from PayMongo's own docs
([Account setup](https://docs.paymongo.com/docs/account-settings-account-setup),
[Philippine entities](https://docs.paymongo.com/docs/account-settings-philippine-entities), both updated
13 Nov 2026):

- Philippine merchant accounts **activated on or after 27 Nov 2026** can no longer skip basic business
  verification to activate and reach the dashboard. Accounts activated earlier aren't affected.
- Sign-up asks "Is your business registered?": **"Already registered (DTI + BIR)"** or **"I will register
  within 30 days."**
- An **Individual** (unregistered) account must upgrade to a registered business type **within 30 days of
  activation, or PayMongo disables it.** While Individual, the wallet can receive but not send money out.
- A business website (or public Facebook Business Page) is required before activation.

**Consequence for us:** don't activate PayMongo until the DTI certificate and BIR 2303 are in hand or
clearly within 30 days. Otherwise the clock can run out mid-launch. Test mode (for staging) works without
activation.

## 2. DTI and BIR checklist (sole proprietorship)

| # | Step | Where | Output | Cost ❓ | Time ❓ |
| --- | --- | --- | --- | --- | --- |
| 1 | Pick 3 business names; check availability | DTI BNRS online (bnrs.dti.gov.ph) | — | free | 10 min |
| 2 | Register the business name. Scope: **city/municipality** is enough for an online business run from home | DTI BNRS | DTI Certificate of Business Name Registration (valid 5 years) | about ₱500 + ₱30 doc stamp | same day online |
| 3 | Barangay business clearance | your barangay hall | clearance | ₱100–₱1,000 | 1–3 days |
| 4 | Mayor's / business permit (home-based business) | city or municipal hall (BPLO) | permit + plate | ₱1,000–₱5,000, varies a lot | 1–7 days |
| 5 | BIR registration: Form 1901 (self-employed) at the RDO of your home address (or BIR ORUS online) | BIR | **Certificate of Registration, Form 2303**; books of accounts; "Ask for Receipt" notice | ₱30 doc stamp; the ₱500 annual registration fee was removed by the Ease of Paying Taxes Act | 1–5 days |
| 6 | Choose income tax: **8% on gross sales above ₱250,000** (simplest if purely self-employed) vs graduated rates. Must be elected at registration or the first quarter | BIR (on 1901 / first 1701Q) | — | — | — |
| 7 | Invoices: under the Ease of Paying Taxes Act, sales are evidenced by **invoices**. Get Authority to Print (printed booklet) or register an e-invoicing / computerized system. Corporate buyers will ask for one | BIR | registered invoices | printer ₱1,500–₱3,000 | 1–2 weeks |
| 8 | Register books of accounts (manual or loose-leaf) | BIR | stamped books | low | with step 5 |
| 9 | Calendar the filings: 1701Q quarterly, 1701/1701A annual, 2551Q percentage tax only if not on 8% | BIR eFPS/eBIRForms | — | — | ongoing |
| 10 | Business bank or e-wallet account in the business name (PayMongo payouts) | bank | account | — | 1–7 days |

Optional but sensible:
- **Data Privacy (NPC).** Registration with the National Privacy Commission is required only above certain
  thresholds (e.g. 250+ employees or sensitive personal data of 1,000+ people). ❓ We collect no sensitive
  personal data, so it's probably not required, but name a Data Protection Officer (you) in the privacy
  notice.
- **Internet Transactions Act (RA 11967).** ❓ Online merchants must show their business name, address and
  contact details and honour consumer rights. Covered by the legal drafts in `04-legal-drafts.md`.

## 3. PayMongo onboarding checklist

Source: [Website guidelines](https://docs.paymongo.com/docs/account-settings-website-guidelines),
[Verification requirements](https://docs.paymongo.com/docs/account-settings-verification-requirements).

**Account owner (KYC):** email + SMS verification, liveness check, one government ID, face match.

**Business (KYB), sole proprietor:**
- [ ] DTI Certificate of Business Name Registration
- [ ] Government ID of the owner (1 primary or 2 secondary)
- [ ] BIR Form 2303
- [ ] Business bank account for payouts
- [ ] Price range in PHP (₱99–₱999)

**Website must have all of these** (status of us-vs-us-chi.vercel.app today):

| Requirement | Today | Action |
| --- | --- | --- |
| Publicly accessible, no password | ✅ | — |
| Complete, not "under construction" | ✅ | — |
| Prices in PHP | ⚠ Packs show "coming soon" with ₱99 only inside a lobby | Add prices to the public `/teams` page and the drafted "Packs" line in the footer/terms (`04-legal-drafts.md`) |
| Philippine address **matching your business documents** | ❌ | Add to Terms/Contact after DTI (placeholder) |
| Terms & Conditions | ✅ `/terms` | Add business name, address |
| Privacy Policy | ✅ `/privacy` | Add business name, DPO line |
| Return & Refund Policy, visible | ⚠ Only a paragraph inside `/terms` | Publish the drafted refund + delivery policy (a `/refunds` section or page) |
| Contact details (email or form) | ⚠ A Gmail address | Use a business address, e.g. `support@[domain]`, set it as PayMongo's Customer Support Email |

**In the dashboard, after approval:** enable GCash, Maya, cards and QR Ph; set Customer Support Email;
create the webhook (see `docs/launch.md`); copy `sk_live_…` only into Vercel (Production, Sensitive).

**Restricted businesses:** the pages read don't list games or digital goods as restricted. ❓ PayMongo may
ask questions under "Enhanced Due Diligence"; describe it plainly: "one-time digital add-on packs for a
browser party game, ₱99".

## 4. Commercial hosting requirements

| Item | Today | Needed before | Cost |
| --- | --- | --- | --- |
| Vercel | **Hobby** (free, personal and non-commercial only) | first sale **and** first paid ad | Pro US$20/month per member |
| Supabase | **Free** (no backups, can pause) | first sale (payment records must be backed up) | Pro US$25/month (daily backups, no pausing) |
| Domain | `us-vs-us-chi.vercel.app` | strongly recommended before checkout and ads (trust, PayMongo review, email) | ₱700–₱1,500/year (.com / .ph varies) |
| Business email | Gmail | PayMongo contact + support | free alias via domain host, or Google Workspace about US$7/month |

Domain switch: add it in Vercel, set `APP_URL`, redeploy (link previews bake the URL in).

## 5. Business contact details to publish

On `/terms` (and footer link "Contact"):

```
[BUSINESS NAME] (DTI Business Name No. [NUMBER]), owned by [OWNER FULL NAME]
[STREET, BARANGAY, CITY, PROVINCE, ZIP], Philippines
Email: [support@domain]  ·  Replies within 1 business day
```

Phone number: optional. PayMongo accepts email or a contact form. A mobile number on a public page attracts
spam; add one only if a corporate buyer needs it.

## 6. Customer support workflow

**Channel:** one email inbox (`[support@domain]`). The Facebook page inbox forwards there or gets checked
daily. No support by DM for payment questions (no card or GCash details ever in chat).

| Case | First response | Resolution |
| --- | --- | --- |
| Paid but pack didn't unlock | within 24 h | Ask the host to tap "Check payment" in the room; else find the payment in PayMongo by email, then `grant` via the normal re-check (a webhook replay from PayMongo dashboard) or refund |
| Lost restore code | within 24 h | `02-payments-and-entitlements.md` §2 |
| Charged twice | within 24 h | Refund the `duplicate` in PayMongo |
| Refund request (other) | within 24 h | Apply the refund policy; if granted, refund + revoke (§3 of the payments doc) |
| Bug / game broke | within 48 h | Ask: phone, browser, room code, time. Check `/admin/metrics` errors and Vercel logs |
| Offensive content / abuse | within 24 h | Rooms expire on their own; delete the room in SQL if needed; note in log |
| Corporate inquiry | within 1 business day | `05-corporate-events.md` |
| Data deletion request | within 7 days | We hold no names or emails ourselves; ask for the room code and nickname, delete that room's rows (or let the retention job do it), confirm by email. Payment records stay as long as tax law requires (BIR: 5 years ❓) |

**Support log** (a Google Sheet, no personal data beyond the email thread link): date, type, room code,
outcome, time to resolve, refund amount. Review weekly with the metrics.

**Canned replies:** keep them in the sheet's second tab; the lost-code reply is in the payments doc.
