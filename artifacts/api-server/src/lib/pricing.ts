import type { PricingTier } from "@workspace/db";

export interface RentalQuote {
  baseDailyUsd: number;
  effectiveDailyUsd: number;
  totalDays: number;
  baseTotalUsd: number;
  totalUsd: number;
  savingsUsd: number;
  appliedTier: PricingTier | null;
}

export function normalizePricingTiers(
  tiers: PricingTier[] | undefined | null,
): PricingTier[] {
  if (!Array.isArray(tiers)) return [];

  const byMinDays = new Map<number, PricingTier>();
  for (const raw of tiers) {
    const minDays = Math.floor(Number(raw.minDays));
    const value = Number(raw.value);
    if (!Number.isFinite(minDays) || minDays < 1 || minDays > 365) continue;
    if (!Number.isFinite(value) || value <= 0) continue;

    if (raw.mode === "discount_percent") {
      const clamped = Math.min(95, Math.max(0.5, Number(value.toFixed(2))));
      byMinDays.set(minDays, {
        minDays,
        mode: "discount_percent",
        value: clamped,
      });
    } else if (raw.mode === "fixed_daily_usd") {
      byMinDays.set(minDays, {
        minDays,
        mode: "fixed_daily_usd",
        value: Number(value.toFixed(2)),
      });
    }
  }

  return Array.from(byMinDays.values()).sort((a, b) => a.minDays - b.minDays);
}

export function resolveEffectivePricingTiers(
  vehicleTiers: PricingTier[] | undefined | null,
  globalTiers: PricingTier[] | undefined | null,
): PricingTier[] {
  const normalizedVehicle = normalizePricingTiers(vehicleTiers);
  if (normalizedVehicle.length > 0) {
    return normalizedVehicle;
  }
  return normalizePricingTiers(globalTiers);
}

export function calculateRentalQuote(
  baseDailyUsd: number,
  totalDays: number,
  vehicleTiers: PricingTier[] | undefined | null,
  globalTiers: PricingTier[] | undefined | null,
): RentalQuote {
  const safeDays = Math.max(0, Math.floor(totalDays));
  const tiers = resolveEffectivePricingTiers(vehicleTiers, globalTiers);

  let appliedTier: PricingTier | null = null;
  for (const tier of tiers) {
    if (safeDays >= tier.minDays) {
      appliedTier = tier;
    }
  }

  let effectiveDailyUsd = baseDailyUsd;
  if (appliedTier) {
    if (appliedTier.mode === "discount_percent") {
      effectiveDailyUsd = Number(
        (baseDailyUsd * (1 - appliedTier.value / 100)).toFixed(2),
      );
    } else {
      effectiveDailyUsd = Number(appliedTier.value.toFixed(2));
    }
  }

  const baseTotalUsd = Number((safeDays * baseDailyUsd).toFixed(2));
  const totalUsd = Number((safeDays * effectiveDailyUsd).toFixed(2));
  const savingsUsd = Number(Math.max(0, baseTotalUsd - totalUsd).toFixed(2));

  return {
    baseDailyUsd,
    effectiveDailyUsd,
    totalDays: safeDays,
    baseTotalUsd,
    totalUsd,
    savingsUsd,
    appliedTier,
  };
}
