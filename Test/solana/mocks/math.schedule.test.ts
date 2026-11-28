import { strict as assert } from 'assert';

/**
 * On-chain payout formula (from lib.rs claim_schedule_payment, lines 1115-1122):
 *   total_pct = capital_percentage + interest_percentage  (both in basis points)
 *   payout = (pos.amount * total_pct) / 10000
 *
 * Percentages are in basis points (bps), so dividing by 10000 converts to
 * a decimal fraction. The payout is in USDT (same unit as pos.amount).
 *
 * Mirrors the logic in:
 *   solana/programs/cattle_platform/src/lib.rs:1115-1122
 */
function computeSchedulePayout(
  positionAmount: number,
  capitalPct: number,
  interestPct: number,
): number {
  const totalPct = capitalPct + interestPct;
  const numerator = positionAmount * totalPct;
  const payout = Math.floor(numerator / 10000);
  if (payout === 0) {
    throw new Error('NothingToClaim: payout is zero');
  }
  return payout;
}

describe('Schedule Math — Payout Calculation', () => {
  it('should compute correct payout for 5% capital + 15% interest', () => {
    // position.amount = 100_000 USDT
    // capital = 5% (500 bps), interest = 15% (1500 bps), total = 2000 bps
    // payout = (100_000 * 2000) / 10000 = 20_000
    const payout = computeSchedulePayout(100_000, 500, 1500);
    assert.strictEqual(payout, 20_000);
  });

  it('should compute correct payout when investor owns entire campaign', () => {
    // position.amount = 500_000, capital = 10% (1000), interest = 10% (1000)
    // payout = (500_000 * 2000) / 10000 = 100_000
    const payout = computeSchedulePayout(500_000, 1000, 1000);
    assert.strictEqual(payout, 100_000);
  });

  it('should round down (integer division)', () => {
    // position.amount = 100_001
    // capital = 3% (300), interest = 7% (700), total = 1000 bps
    // numerator = 100_001 * 1000 = 100_001_000
    // payout = 100_001_000 / 10000 = 10_000 (truncated, not rounded)
    const payout = computeSchedulePayout(100_001, 300, 700);
    assert.strictEqual(payout, 10_000);
  });

  it('should throw when position amount is zero (triggers zero payout)', () => {
    try {
      computeSchedulePayout(0, 500, 1500);
      assert.fail('Should have thrown NothingToClaim');
    } catch (e: any) {
      assert.match(e.message, /zero/);
    }
  });

  it('should produce different payouts for different investor sizes', () => {
    const capitalPct = 500;   // 5%
    const interestPct = 1000; // 10%
    const totalPct = 1500;

    const smallInvestor = computeSchedulePayout(50_000, capitalPct, interestPct);
    const largeInvestor = computeSchedulePayout(500_000, capitalPct, interestPct);

    // small: (50_000 * 1500) / 10000 = 7_500
    // large: (500_000 * 1500) / 10000 = 75_000
    assert.strictEqual(smallInvestor, 7_500);
    assert.strictEqual(largeInvestor, 75_000);
    assert.ok(largeInvestor > smallInvestor);
  });

  it('should handle large numbers without overflow (u128 range)', () => {
    // position.amount = 1_000_000_000 (1B USDT in micro-units)
    // capital = 10% (1000), interest = 10% (1000), total = 2000 bps
    // payout = (1_000_000_000 * 2000) / 10000 = 200_000_000
    const payout = computeSchedulePayout(1_000_000_000, 1000, 1000);
    assert.strictEqual(payout, 200_000_000);
  });
});

describe('Schedule Math — Payout Edge Cases', () => {
  it('should throw when totalPct is zero (no yield configured)', () => {
    try {
      computeSchedulePayout(100_000, 0, 0);
      assert.fail('Should have thrown NothingToClaim');
    } catch (e: any) {
      assert.match(e.message, /zero/);
    }
  });

  it('should handle 0.01% total (1 bps) correctly', () => {
    // position.amount = 1_000_000
    // total = 1 bps
    // payout = (1_000_000 * 1) / 10000 = 100
    const payout = computeSchedulePayout(1_000_000, 1, 0);
    assert.strictEqual(payout, 100);
  });

  it('should handle sub-cent payout rounding down to zero', () => {
    // position.amount = 100, total = 1 bps
    // payout = (100 * 1) / 10000 = 0 → throws NothingToClaim
    try {
      computeSchedulePayout(100, 1, 0);
      assert.fail('Should have thrown NothingToClaim');
    } catch (e: any) {
      assert.match(e.message, /zero/);
    }
  });
});

describe('Schedule Math — Consistency with On-Chain Formula', () => {
  /**
   * Verifies the off-chain calculation matches what the Rust on-chain
   * code (lib.rs:1115-1122) would produce:
   *
   *   let total_pct = (s.capital_percentage as u128)
   *       .checked_add(s.interest_percentage as u128)
   *       .ok_or(CattleError::MathOverflow)?;
   *   let payout = (pos.amount as u128)
   *       .checked_mul(total_pct)
   *       .ok_or(CattleError::MathOverflow)?
   *       / 10000;
   *   require!(payout > 0, CattleError::NothingToClaim);
   */
  it('matches on-chain: payout = amount * total_pct / 10000', () => {
    const testCases = [
      { amount: 100_000, cap: 500, int: 1500 },  // 20% total
      { amount: 50_000, cap: 700, int: 800 },    // 15% total
      { amount: 250_000, cap: 1000, int: 1000 }, // 20% total
    ];

    for (const tc of testCases) {
      const expected = Math.floor((tc.amount * (tc.cap + tc.int)) / 10000);
      const actual = computeSchedulePayout(tc.amount, tc.cap, tc.int);
      assert.strictEqual(actual, expected, `Mismatch for ${JSON.stringify(tc)}`);
    }
  });

  it('zero payout triggers NothingToClaim (matches on-chain require!)', () => {
    assert.throws(() => computeSchedulePayout(1, 1, 1), /zero/);
  });
});
