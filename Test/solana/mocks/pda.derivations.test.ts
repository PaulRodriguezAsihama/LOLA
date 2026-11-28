import { strict as assert } from 'assert';
import { PublicKey } from '@solana/web3.js';
import {
  derivePlatformPda,
  derivePolicyPda,
  derivePolicyRegistryPda,
  deriveTemplatePda,
  deriveTemplateRegistryPda,
  deriveProjectPda,
  deriveMintPda,
  deriveMetadataPda,
  deriveCampaignPda,
  deriveVaultPda,
  deriveStatsPda,
  deriveSchedulePda,
  deriveInvestorPositionPda,
  deriveVestingPda,
  deriveVestingStatePda,
  deriveScheduleClaimPda,
} from '../../../backend/src/solana/pda';
import { CATTLE_PROGRAM_ID, SEEDS } from '../../../backend/src/solana/constants';
import { RUST_SEEDS, SEED_VALIDATION, computePda, FIXTURES } from '../helpers/fixtures';

const PROGRAM_ID = new PublicKey(CATTLE_PROGRAM_ID);

function buf(s: string): Buffer {
  return Buffer.from(s);
}

function u32le(n: number): Buffer {
  const a = new Uint32Array([n]);
  return Buffer.from(a.buffer);
}

function pubkeyBuf(w: string): Buffer {
  return new PublicKey(w).toBuffer();
}

describe('PDA Derivations — Seed Constant Cross-Validation', () => {
  it('should have VESTING_STATE_SEED in TypeScript SEEDS (bug detection)', () => {
    assert.strictEqual(SEEDS.vestingState, 'vesting_state',
      'VESTING_STATE_SEED missing from TypeScript SEEDS — Rust uses this for Vesting account PDA');
  });

  it('should have SCHEDULE_CLAIM_SEED in TypeScript SEEDS', () => {
    assert.strictEqual(SEEDS.scheduleClaim, 'schedule_claim');
  });

  for (const [key, { ts, rust }] of Object.entries(SEED_VALIDATION)) {
    it(`${key}: TS seed matches Rust seed`, () => {
      if (ts === undefined) {
        assert.fail(`${key} is missing from TypeScript SEEDS but exists in Rust`);
      } else {
        assert.strictEqual(ts, rust, `${key} mismatch between TS and Rust`);
      }
    });
  }
});

describe('PDA Derivations — Platform Registry', () => {
  it('derivePlatformPda matches manual computation', () => {
    const manual = computePda([buf(RUST_SEEDS.PLATFORM_SEED)]);
    const fromFunc = derivePlatformPda();
    assert.strictEqual(fromFunc, manual);
  });
});

describe('PDA Derivations — Policy', () => {
  it('derivePolicyPda matches manual computation', () => {
    const manual = computePda([buf(RUST_SEEDS.POLICY_SEED), u32le(FIXTURES.POLICY_ID), u32le(FIXTURES.POLICY_VERSION)]);
    const fromFunc = derivePolicyPda(FIXTURES.POLICY_ID, FIXTURES.POLICY_VERSION);
    assert.strictEqual(fromFunc, manual);
  });

  it('derivePolicyRegistryPda matches manual computation', () => {
    const manual = computePda([buf(RUST_SEEDS.POLICY_SEED)]);
    const fromFunc = derivePolicyRegistryPda();
    assert.strictEqual(fromFunc, manual);
  });
});

describe('PDA Derivations — Template', () => {
  it('deriveTemplatePda matches manual computation', () => {
    const manual = computePda([buf(RUST_SEEDS.TEMPLATE_SEED), u32le(FIXTURES.TEMPLATE_ID)]);
    const fromFunc = deriveTemplatePda(FIXTURES.TEMPLATE_ID);
    assert.strictEqual(fromFunc, manual);
  });

  it('deriveTemplateRegistryPda matches manual computation', () => {
    const manual = computePda([buf(RUST_SEEDS.TEMPLATE_SEED)]);
    const fromFunc = deriveTemplateRegistryPda();
    assert.strictEqual(fromFunc, manual);
  });
});

describe('PDA Derivations — Project', () => {
  it('deriveProjectPda matches manual computation', () => {
    const manual = computePda([buf(RUST_SEEDS.PROJECT_SEED), buf(FIXTURES.PROJECT_ID)]);
    const fromFunc = deriveProjectPda(FIXTURES.PROJECT_ID);
    assert.strictEqual(fromFunc, manual);
  });

  it('deriveMintPda matches manual computation', () => {
    const manual = computePda([buf(RUST_SEEDS.MINT_SEED), buf(FIXTURES.PROJECT_ID)]);
    const fromFunc = deriveMintPda(FIXTURES.PROJECT_ID);
    assert.strictEqual(fromFunc, manual);
  });

  it('deriveMetadataPda matches manual computation', () => {
    const manual = computePda([buf(RUST_SEEDS.METADATA_SEED), buf(FIXTURES.PROJECT_ID)]);
    const fromFunc = deriveMetadataPda(FIXTURES.PROJECT_ID);
    assert.strictEqual(fromFunc, manual);
  });
});

describe('PDA Derivations — Campaign', () => {
  it('deriveCampaignPda matches manual computation', () => {
    const manual = computePda([buf(RUST_SEEDS.CAMPAIGN_SEED), buf(FIXTURES.CAMPAIGN_ID)]);
    const fromFunc = deriveCampaignPda(FIXTURES.CAMPAIGN_ID);
    assert.strictEqual(fromFunc, manual);
  });
});

describe('PDA Derivations — Vault & Stats', () => {
  it('deriveVaultPda matches manual computation', () => {
    const manual = computePda([buf(RUST_SEEDS.VAULT_SEED), buf(FIXTURES.CAMPAIGN_ID)]);
    const fromFunc = deriveVaultPda(FIXTURES.CAMPAIGN_ID);
    assert.strictEqual(fromFunc, manual);
  });

  it('deriveStatsPda matches manual computation', () => {
    const manual = computePda([buf(RUST_SEEDS.STATS_SEED), buf(FIXTURES.CAMPAIGN_ID)]);
    const fromFunc = deriveStatsPda(FIXTURES.CAMPAIGN_ID);
    assert.strictEqual(fromFunc, manual);
  });
});

describe('PDA Derivations — Schedule', () => {
  it('deriveSchedulePda uses correct seed order (schedule, campaign_id, index)', () => {
    const manual = computePda([
      buf(RUST_SEEDS.SCHEDULE_SEED),
      buf(FIXTURES.CAMPAIGN_ID),
      u32le(FIXTURES.SCHEDULE_INDEX),
    ]);
    const fromFunc = deriveSchedulePda(FIXTURES.CAMPAIGN_ID, FIXTURES.SCHEDULE_INDEX);
    assert.strictEqual(fromFunc, manual);
  });
});

describe('PDA Derivations — Investor Position', () => {
  it('deriveInvestorPositionPda uses correct seed order (position, campaign_id, investor)', () => {
    const manual = computePda([
      buf(RUST_SEEDS.POSITION_SEED),
      buf(FIXTURES.CAMPAIGN_ID),
      pubkeyBuf(FIXTURES.INVESTOR),
    ]);
    const fromFunc = deriveInvestorPositionPda(FIXTURES.CAMPAIGN_ID, FIXTURES.INVESTOR);
    assert.strictEqual(fromFunc, manual);
  });
});

describe('PDA Derivations — Vesting', () => {
  it('deriveVestingPda uses VESTING_SEED (not VESTING_STATE_SEED)', () => {
    const manual = computePda([
      buf(RUST_SEEDS.VESTING_SEED),
      buf(FIXTURES.CAMPAIGN_ID),
      pubkeyBuf(FIXTURES.INVESTOR),
    ]);
    const fromFunc = deriveVestingPda(FIXTURES.CAMPAIGN_ID, FIXTURES.INVESTOR);
    assert.strictEqual(fromFunc, manual);
  });

  it('deriveVestingStatePda uses VESTING_STATE_SEED', () => {
    const manual = computePda([
      buf(RUST_SEEDS.VESTING_STATE_SEED),
      buf(FIXTURES.CAMPAIGN_ID),
      pubkeyBuf(FIXTURES.INVESTOR),
    ]);
    const fromFunc = deriveVestingStatePda(FIXTURES.CAMPAIGN_ID, FIXTURES.INVESTOR);
    assert.strictEqual(fromFunc, manual);
  });

  it('deriveVestingPda and deriveVestingStatePda produce different addresses', () => {
    const vestingToken = deriveVestingPda(FIXTURES.CAMPAIGN_ID, FIXTURES.INVESTOR);
    const vestingState = deriveVestingStatePda(FIXTURES.CAMPAIGN_ID, FIXTURES.INVESTOR);
    assert.notStrictEqual(vestingToken, vestingState);
  });
});

describe('PDA Derivations — Schedule Claim', () => {
  it('deriveScheduleClaimPda uses correct seed order (schedule_claim, campaign_id, investor, index)', () => {
    const manual = computePda([
      buf(RUST_SEEDS.SCHEDULE_CLAIM_SEED),
      buf(FIXTURES.CAMPAIGN_ID),
      pubkeyBuf(FIXTURES.INVESTOR),
      u32le(FIXTURES.SCHEDULE_INDEX),
    ]);
    const fromFunc = deriveScheduleClaimPda(FIXTURES.CAMPAIGN_ID, FIXTURES.INVESTOR, FIXTURES.SCHEDULE_INDEX);
    assert.strictEqual(fromFunc, manual);
  });
});

describe('PDA Derivations — All PDAs are valid addresses', () => {
  it('every derived PDA is a valid public key and on the cattle_platform program', () => {
    const pdas = [
      derivePlatformPda(),
      derivePolicyPda(FIXTURES.POLICY_ID, FIXTURES.POLICY_VERSION),
      derivePolicyRegistryPda(),
      deriveTemplatePda(FIXTURES.TEMPLATE_ID),
      deriveTemplateRegistryPda(),
      deriveProjectPda(FIXTURES.PROJECT_ID),
      deriveMintPda(FIXTURES.PROJECT_ID),
      deriveMetadataPda(FIXTURES.PROJECT_ID),
      deriveCampaignPda(FIXTURES.CAMPAIGN_ID),
      deriveVaultPda(FIXTURES.CAMPAIGN_ID),
      deriveStatsPda(FIXTURES.CAMPAIGN_ID),
      deriveSchedulePda(FIXTURES.CAMPAIGN_ID, FIXTURES.SCHEDULE_INDEX),
      deriveInvestorPositionPda(FIXTURES.CAMPAIGN_ID, FIXTURES.INVESTOR),
       deriveVestingPda(FIXTURES.CAMPAIGN_ID, FIXTURES.INVESTOR),
       deriveVestingStatePda(FIXTURES.CAMPAIGN_ID, FIXTURES.INVESTOR),
       deriveScheduleClaimPda(FIXTURES.CAMPAIGN_ID, FIXTURES.INVESTOR, FIXTURES.SCHEDULE_INDEX),
    ];

    for (const address of pdas) {
      const pubkey = new PublicKey(address);
      assert.ok(!pubkey.toBuffer().equals(Buffer.alloc(32)), `Invalid PDA (zero address): ${address}`);
      assert.ok(!PublicKey.isOnCurve(pubkey.toBuffer()), `Expected off-curve PDA but got on-curve: ${address}`);
    }
  });
});
