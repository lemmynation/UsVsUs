import { describe, expect, it } from "vitest";
import { isCrossSiteWrite } from "@/lib/same-origin";

const HOST = "https://playusvsus.com";
const h = (init: Record<string, string>) => new Headers(init);

describe("isCrossSiteWrite", () => {
  it("lets reads through, whoever asks", () => {
    expect(isCrossSiteWrite("GET", h({ origin: "https://evil.example", "sec-fetch-site": "cross-site" }), HOST)).toBe(
      false,
    );
  });

  it("lets our own pages write", () => {
    expect(isCrossSiteWrite("POST", h({ origin: HOST, "sec-fetch-site": "same-origin" }), HOST)).toBe(false);
  });

  it("lets server-to-server calls write (webhook, cron: no Origin, no Sec-Fetch-Site)", () => {
    expect(isCrossSiteWrite("POST", h({ "content-type": "application/json" }), HOST)).toBe(false);
  });

  it("blocks another site's form or fetch", () => {
    expect(isCrossSiteWrite("POST", h({ origin: "https://evil.example" }), HOST)).toBe(true);
    expect(isCrossSiteWrite("POST", h({ "sec-fetch-site": "cross-site" }), HOST)).toBe(true);
    expect(isCrossSiteWrite("DELETE", h({ origin: "https://evil.example" }), HOST)).toBe(true);
  });

  it("blocks sibling subdomains and other Vercel apps", () => {
    expect(isCrossSiteWrite("POST", h({ "sec-fetch-site": "same-site" }), HOST)).toBe(true);
    expect(isCrossSiteWrite("POST", h({ origin: "https://other.vercel.app" }), HOST)).toBe(true);
  });

  it("requires the same scheme and port as the application", () => {
    expect(isCrossSiteWrite("POST", h({ origin: "http://playusvsus.com" }), HOST)).toBe(true);
    expect(isCrossSiteWrite("POST", h({ origin: HOST + ":8443" }), HOST)).toBe(true);
  });

  it("blocks opaque origins (sandboxed frames)", () => {
    expect(isCrossSiteWrite("POST", h({ origin: "null" }), HOST)).toBe(true);
  });
});
