import "server-only";
import { allowTestCheckout } from "./payment-env";
import { getRoomStore } from "@/lib/rooms/server";
import { FakePaymentProvider } from "./fake-provider";
import { createPremiumService, type PremiumService } from "./service";

// One fake provider per server process (its checkouts live in memory), surviving dev hot reloads.
const globalForFake = globalThis as unknown as { __usVsUsFakeProvider?: FakePaymentProvider };

export function getFakeProvider(): FakePaymentProvider | null {
  if (!allowTestCheckout(process.env)) return null;
  globalForFake.__usVsUsFakeProvider ??= new FakePaymentProvider();
  return globalForFake.__usVsUsFakeProvider;
}

export function getPremiumService(): PremiumService {
  return createPremiumService({ store: getRoomStore(), provider: getFakeProvider(), now: () => new Date() });
}
