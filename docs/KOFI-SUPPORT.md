# Optional Ko-fi support

Review date 2026-12-21. Base production revision a5ea6f9. Hold production.

The homepage shows one translated invitation between the FAQ and footer. Keeping the header and footer links unchanged avoids duplicating the ask beside navigation. Mind Match and Mutation Machine show a compact link after feedback on their final reports. No link appears in the lobby, rounds, individual reveals or Party Screen.

All three placements share a native link to https://ko-fi.com/xwaterlemon with a separate tab, no opener and no referrer. The app sends no payment data, receives no payment status and grants no benefits. No new scripts, dependencies, services, credentials, data stores, paid ads or changes to game access are needed.

The [event dictionary](analytics/EVENT-DICTIONARY.md) and privacy notice cover the optional Google Analytics click event. To compare interest, filter by support_kofi_click and group by placement using an event-scoped custom dimension if configured. Counts cover consenting browsers only.

## Checks and release decision

- Run npm run check, npm run build and npm run test:security. Run Playwright analytics.spec.ts with E2E_ANALYTICS=1 in the isolated CI build. Google is intercepted and the external tab receives a test document. Confirm the destination separately without making a payment.
- Check the homepage at phone, tablet and desktop widths. Verify no Ko-fi requests on load, readable translated text, visible keyboard focus and a working rematch after closing the external tab.
- Keep the [release checklist](security/SECURITY-RELEASE-CHECKLIST.md) in force. H01 requires written hosting clearance for this use or an approved eligible plan. B01 requires a recoverable backup and timed isolated restore. Verify protected preview, provider settings, privacy review, required checks, rollback target and explicit owner approval before merging.
- Roll back by reverting the feature commit via reviewed PR or restoring the previously verified deployment under the incident process. No database rollback is needed.
