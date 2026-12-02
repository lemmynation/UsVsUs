# C (cont.). Legal drafts — NOT PUBLISHED, needs owner approval

These are drafts to add to the existing `/terms` and `/privacy` pages (English only, on purpose). Nothing
here is live. Not legal advice: have a lawyer or a DTI-registered business adviser read them once before
the first sale. Placeholders are in `[BRACKETS]`; fill them from your DTI certificate.

When approved, I'll put them into `app/terms/page.tsx`, `app/privacy/page.tsx` and bump `LAST_UPDATED` in
`components/legal/legal-page.tsx`, in one PR you review before merging.

---

## 1. Terms and Conditions — additions

**New first section, "Who we are":**

> Us vs. Us is run by **[BUSINESS NAME]**, a sole proprietorship registered with the Department of Trade and
> Industry (Business Name No. **[DTI NUMBER]**), owned by **[OWNER FULL NAME]**, at **[FULL ADDRESS]**,
> Philippines. Contact: **[support@domain]**.

**Replace "Premium packs" bullets with:**

> - **What you buy.** A premium pack is a digital add-on: extra questions and rounds for one game type. The
>   price, in Philippine pesos, is shown before you pay. Current packs: Chaos Night (₱99) and Date Night Deep
>   Dive (₱99). Event packages for teams are quoted separately.
> - **How you pay.** On PayMongo's checkout page (GCash, Maya, card or QR Ph), under their terms too. We never
>   see your card or e-wallet details. PayMongo emails you a receipt.
> - **Delivery.** See the Digital Delivery Policy below.
> - **Refunds.** See the Refund Policy below.
> - **Restore code.** My packs shows a code that brings the pack back on up to 3 phones. Treat it like a
>   password. A code shared beyond that may be blocked.

**Add to "Who can play":** "Paying for a pack needs someone 18 or over, or a parent's or guardian's consent."

---

## 2. Refund Policy (new section, linked from the footer as "Refunds")

> **Refund Policy**
>
> Packs are digital and unlock as soon as payment is confirmed, so we don't normally refund a pack once it has
> unlocked. You **will** get a full refund if:
>
> 1. you were charged twice, or paid for a pack the room already had;
> 2. you paid and the pack didn't unlock, and we can't fix it within 3 days of you telling us;
> 3. the pack doesn't work as described and we can't fix it; or
> 4. the law requires a refund.
>
> **How to ask.** Email **[support@domain]** within **30 days** of paying, from the email you used at
> checkout, with the date, amount and how you paid (the PayMongo receipt is ideal). We reply within 1
> business day.
>
> **How it's paid.** Through PayMongo, back to the card or e-wallet you used. Card refunds can take 5–15
> business days to show, e-wallets usually sooner ❓ (confirm PayMongo's current timings). A refunded pack is
> removed from the room and from every phone that had it.
>
> **Events.** Team event packages: full refund if cancelled at least 3 days before the event date; after that,
> we'll move the date once at no cost.
>
> Nothing in this policy limits your rights under the Consumer Act of the Philippines or other law.

---

## 3. Digital Product Delivery Policy (new section)

> **Delivery of digital packs**
>
> - **No physical goods are shipped.** A pack is delivered inside the game.
> - **When.** Normally within a minute of payment, in the room you bought it from, for everyone in that room.
>   If you close the checkout early, it unlocks when our payment check completes; tap **Check payment** in the
>   room if it hasn't.
> - **Where it stays.** The pack belongs to the phone and browser that bought it (no account needed) and
>   unlocks in every room you host from there. Your **restore code** on My packs brings it back on up to 3
>   phones, e.g. after clearing your browser or changing phones.
> - **Proof.** PayMongo emails a receipt to the address you gave at checkout.
> - **If it doesn't arrive.** Email **[support@domain]** with your receipt; we'll unlock it or refund it (see
>   the Refund Policy).
> - **How long.** For as long as we run Us vs. Us. If we ever stop selling or close a pack, we'll give at least
>   30 days' notice on the site, and refund packs bought in the 30 days before the notice.
> - **Event packages.** Unlocked by us on the rooms you name, after payment. The organiser's phone keeps the
>   pack afterwards.

---

## 4. Privacy notice — changes

- **Who we are:** same block as the Terms, plus "Data Protection Officer: [OWNER FULL NAME],
  [support@domain]."
- **Payments section, add:** "PayMongo collects the name and email you type at checkout and sends you a
  receipt. We can see that email in our PayMongo account and use it only to answer your support requests
  (for example, to find a lost restore code). We don't copy it into our own database."
- **How long we keep it, change the purchase line:** "Purchase records: kept while your pack works, and at
  least as long as tax law requires us to keep sales records ❓ (BIR: generally 5 years)."
- **Your rights:** "You can ask to see, correct or delete your data, or object to how we use it, by emailing
  [support@domain]. You can also complain to the National Privacy Commission (privacy.gov.ph)."
- **If paid ads start with a tracking pixel** (not planned, see the marketing plan): the "no cookies from
  other companies" and "no tracking you across other sites" sentences become false and must change, and a
  consent banner is needed first.

---

## 5. Approval checklist

- [ ] DTI details and address filled in
- [ ] Support email exists and is monitored
- [ ] Refund window (30 days) and event cancellation terms OK with you
- [ ] Reviewed by an adviser (recommended)
- [ ] Your written "publish" in chat → I open the PR → you review → merge
