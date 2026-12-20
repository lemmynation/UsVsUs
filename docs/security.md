# Security controls for the free game

- Use server-only data access, typed request validation and session-scoped room views. Keep database
  row policies and function grants under review with every migration. The migration tests check the SQL
  files, not the live database.
- Player and display cookies are HTTP-only. The admin cookie has a signed seven-day expiry and is
  invalidated by changing the admin token. A release changing its format requires a fresh login.
- API writes have origin checks. Body readers enforce byte limits even without a length header.
  Rate limits on creation, joining, admin login, pairing and restore use a shared store with local fallback.
- Checkout and payment callbacks are disabled. The in-memory checkout fixture only runs in isolated tests.
  Historical payment setup instructions do not apply to this release.
- The main CSP permits inline bootstrap code for partial prerendering, blocks inline handler attributes,
  and restricts external connections. Google measurement loads in a separate same-origin document
  after consent. Test changes to both policies with the analytics suite.
- CI checks the build, dependency advisories, secret patterns, static analysis and isolated regression suites.
  Run `npm run check`, `npm run build`, `npm run test:security` and `npm run test:e2e`. Run
  `analytics.spec.ts` separately with `E2E_ANALYTICS=1`. Use CI mode to test built pages.

## Release checklist

1. Verify the production alias, source SHA, environment scopes and previous deployment before release.
2. Require CI and code scanning on reviewed pull requests. Keep privileged credentials out of previews.
   Never paste secrets, private logs, screenshots with identifiers or incident evidence into issues.
3. Check public-page navigation, consent and core play on mobile and desktop. Confirm the deployed SHA
   after a merge, and use the provider's previous production deployment for critical regressions.
4. Treat realtime messages as hints. Always fetch authoritative room state through membership checks.
   Validate any change to channel permissions against an isolated database before rollout.
5. Confirm hosting terms, backup recovery, retention and independent payment review before commercial use.
