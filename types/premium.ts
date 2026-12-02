/**
 * A pending payment is just an intent; only the server, after asking the
 * provider, can turn it into "paid" and unlock the pack for the room.
 * `duplicate` = paid, but the room already had the pack (refund it).
 */
export type PaymentStatus = "pending" | "paid" | "duplicate";
export type PaymentProviderName = "paymongo" | "fake" | "manual";

export interface Payment {
  id: string;
  /** Null once the room has been cleaned up (paid records are kept). */
  roomId: string | null;
  packSlug: string;
  provider: PaymentProviderName;
  checkoutId: string | null;
  checkoutUrl: string | null;
  providerPaymentId: string | null;
  amountMinor: number;
  currency: "PHP";
  status: PaymentStatus;
  createdByPlayerId: string | null;
  createdAt: string;
  paidAt: string | null;
}

/** A pack this phone owns. `paymentId` doubles as the restore code, so only its owner ever sees it. */
export interface OwnedPack {
  packSlug: string;
  paymentId: string;
  grantedAt: string;
}

export type RestoreOutcome = "restored" | "already" | "not_found" | "limit";

/** How many phones one purchase can own its pack on (kept in step with `restore_owned_pack`). */
export const MAX_PHONES_PER_PURCHASE = 3;

/** Premium packs as a room member sees them. */
export interface PremiumView {
  /** False when no payment provider is configured: premium stays hidden. */
  enabled: boolean;
  packs: Array<{
    slug: string;
    name: string;
    emoji: string;
    tagline: string;
    perks: string[];
    price: string;
    unlocked: boolean;
  }>;
  /** A checkout was started and hasn't been confirmed yet. */
  pendingCheckout: boolean;
  /**
   * While payments are off: the mode's packs shown as "coming soon" with the proposed price (nothing
   * to buy), so the host can say they'd play one. Measures demand before anyone can pay.
   */
  comingSoon?: Array<{ slug: string; name: string; emoji: string; tagline: string; price: string }>;
}
