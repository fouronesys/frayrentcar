import type { PricingTier } from '@workspace/api-client-react';

export interface MobileRentalQuote {
  baseDailyUsd: number;
  effectiveDailyUsd: number;
  totalDays: number;
  baseTotalUsd: number;
  totalUsd: number;
  savingsUsd: number;
  appliedTier: PricingTier | null;
}

export function calculateRentalDays(startDate: string, endDate: string): number {
  const [sy, sm, sd] = startDate.split('-').map(Number);
  const [ey, em, ed] = endDate.split('-').map(Number);
  const start = Date.UTC(sy, sm - 1, sd);
  const end = Date.UTC(ey, em - 1, ed);
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff === 0 ? 1 : diff);
}

export function resolveEffectivePricingTiers(
  vehicleTiers: PricingTier[] | undefined | null,
  globalTiers: PricingTier[] | undefined | null,
): PricingTier[] {
  const source =
    Array.isArray(vehicleTiers) && vehicleTiers.length > 0
      ? vehicleTiers
      : Array.isArray(globalTiers)
        ? globalTiers
        : [];
  return [...source].sort((a, b) => a.minDays - b.minDays);
}

export function calculateRentalQuote(
  baseDailyUsd: number,
  totalDays: number,
  vehicleTiers: PricingTier[] | undefined | null,
  globalTiers: PricingTier[] | undefined | null,
): MobileRentalQuote {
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
    if (appliedTier.mode === 'discount_percent') {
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

export function formatTierLabel(tier: PricingTier): string {
  if (tier.mode === 'discount_percent') {
    return `${tier.minDays}+ días: -${tier.value}%`;
  }
  return `${tier.minDays}+ días: $${tier.value}/día`;
}
