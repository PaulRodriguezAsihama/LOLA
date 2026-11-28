/**
 * update-platform-collateral-mint.ts
 *
 * Updates the platform registry's default collateral mint in the database
 * to use the correct devnet SPL token mint.
 *
 * The on-chain platform registry cannot be updated via current program instructions,
 * but the DB value is used as the frontend default.
 *
 * Usage:
 *   $env:DATABASE_URL="postgres://..."
 *   npm run build && node dist/scripts/update-platform-collateral-mint.js
 */
import {DefaultCrudRepository} from '@loopback/repository';
import {PlatformRegistry} from '../models';
import {PlatformRegistryRepository} from '../repositories';
import {PgDataSource} from '../datasources';

const CORRECT_COLLATERAL_MINT = 'HNLkwRZx3ra8oxVrE3WkZmVe4WXrtEDexkHZLyxQBzpX';

async function main() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    throw new Error('DATABASE_URL is required');
  }

  console.log('── Update Platform Registry Collateral Mint ──');
  console.log('Target mint:', CORRECT_COLLATERAL_MINT);

  // Create data source
  const ds = new PgDataSource({url: dbUrl});

  // Connect first with timeout
  await Promise.race([
    new Promise<void>((resolve, reject) => {
      ds.once('connected', resolve);
      ds.once('error', reject);
    }),
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Connection timeout')), 10000)),
  ]);

  const repo = new PlatformRegistryRepository(ds);

  // Get current registry
  const current = await repo.findOne({order: ['createdAt DESC']});
  if (!current) {
    console.log('No platform registry found in DB');
    return;
  }

  console.log('Current registry:');
  console.log('  ID:', current.id);
  console.log('  Platform ID:', current.platformId);
  console.log('  Default collateral mint:', current.defaultCollateralMint);
  console.log('  Default soft cap (bps):', current.defaultSoftCapBps);
  console.log('  Default hard cap (bps):', current.defaultHardCapBps);

  if (current.defaultCollateralMint === CORRECT_COLLATERAL_MINT) {
    console.log('✅ Already set to correct mint');
    return;
  }

  // Update
  await repo.updateById(current.id, {
    defaultCollateralMint: CORRECT_COLLATERAL_MINT,
    updatedAt: new Date(),
  });

  console.log('✅ Updated defaultCollateralMint to:', CORRECT_COLLATERAL_MINT);
}

main().catch(err => {
  console.error('❌ Failed:', err);
  process.exit(1);
});