import { defineConfig } from "@playwright/test";

// Exercise the built app with real limits and no gateway. Do not reuse a live
// server or inherit any database, admin or payment settings from the developer.
const baseURL = "http://localhost:3127";
export default defineConfig({
  testDir: "tests/security",
  workers: 1,
  use: { baseURL },
  outputDir: "test-results/security",
  webServer: {
    command: "next start --hostname localhost --port 3127",
    url: baseURL,
    reuseExistingServer: false,
    env: {
      ROOM_STORE: "memory",
      RATE_LIMITS: "on",
      USVSUS_E2E: "",
      ADMIN_TOKEN: "",
      CRON_SECRET: "",
      PAYMENT_PROVIDER: "",
      PAYMONGO_SECRET_KEY: "",
      PAYMONGO_WEBHOOK_SECRET: "",
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
      SUPABASE_SECRET_KEY: "",
    },
  },
});
