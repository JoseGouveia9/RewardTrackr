import { describe, expect, it, vi } from "vitest";
import type { SoloMiningRawRecord } from "@/types/rewards";
import { transformSoloMining } from "@/features/export/utils/transformers/mappers";

vi.mock("@/features/export/utils/transformers/fetch-nft-details", () => ({
  fetchSoloMiningNftDetails: vi.fn(),
}));
vi.mock("@/features/export/api/historical-price", () => ({ fetchHistoricalPrice: vi.fn() }));

const protectedDay: SoloMiningRawRecord = {
  createdAt: "2026-12-06T01:10:35.182Z",
  nftIncomeStatisticId: 12515,
  rewardProtection: "partial",
  totalInBtc: 7.052616e-6,
  totalInGmt: null,
  poolRewardInBtc: 0.000114696331,
  goBtcPayBonus: 1.5221e-8,
  totalPower: 260.2415,
  totalKwConsumed: 92.534939999999,
  c1InBtc: 0,
  c2InBtc: 0,
  c1MaintenanceInGmt: 10.061273478165,
  c2MaintenanceInGmt: 5.036673030119,
  chargedC1MaintenanceInGmt: 0.501024875147,
  chargedC2MaintenanceInGmt: 0.309661364971,
  totalDiscount: 0.2589,
  incomeStatistic: { btcCourseInUsd: 42917.57213709438, gmtPrice: 0.3408 },
};

const normalDay: SoloMiningRawRecord = {
  ...protectedDay,
  createdAt: "2026-12-07T01:10:34.549Z",
  rewardProtection: null,
  totalInBtc: 0.000113239363,
  poolRewardInBtc: 0.000113222946,
  goBtcPayBonus: 1.6422e-8,
  c1MaintenanceInGmt: 10.205005907789,
  c2MaintenanceInGmt: 5.108625225894,
  chargedC1MaintenanceInGmt: 10.205005907789,
  chargedC2MaintenanceInGmt: 5.108625225894,
  incomeStatistic: { btcCourseInUsd: 45893.99056223201, gmtPrice: 0.336 },
};

describe("solo mining reward protection", () => {
  it("drops the protected miners' pool share and maintenance on December 6", async () => {
    const record = await transformSoloMining(protectedDay, 1);
    const btcPerGmt = 0.3408 / 42917.57213709438;

    expect(record.poolReward).toBe(protectedDay.totalInBtc);
    expect(record.maintenanceGMT).toBeCloseTo(0.810686240118, 10);
    expect(record.maintenance).toBeCloseTo(0.810686240118 * btcPerGmt, 14);
    expect(record.reward).toBeCloseTo(7.052616e-6 - 0.810686240118 * btcPerGmt, 14);
    expect(record.reward).toBeGreaterThan(0);

    expect(record.protectedPoolReward).toBeCloseTo(0.000107658936, 14);
    expect(record.protectedMaintenanceGMT).toBeCloseTo(14.287260268166, 10);
    expect(record.protectedMaintenanceUSD).toBeCloseTo(14.287260268166 * 0.3408, 10);
    expect(record.satsPerTh).toBeCloseTo(((0.000114696331 + 1.5221e-8) * 1e8) / 260.2415, 10);
  });

  it("leaves days without reward protection untouched", async () => {
    const record = await transformSoloMining(normalDay, 1);

    expect(record.maintenanceGMT).toBeCloseTo(15.313631133683, 10);
    expect(record.satsPerTh).toBeCloseTo((0.000113239363 * 1e8) / 260.2415, 10);
    expect(record.protectedPoolReward).toBeUndefined();
    expect(record.protectedMaintenanceGMT).toBeUndefined();
  });
});
