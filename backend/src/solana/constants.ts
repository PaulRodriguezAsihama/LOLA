/**
 * Canonical Solana program id + PDA seeds.
 *
 * MUST match:
 *  - `solana/programs/cattle_platform/src/state.rs` (seeds constants)
 *  - `solana/Anchor.toml` ([programs.*] cattle_platform)
 *
 * After `anchor keys sync` the id below must be replaced here AND in Anchor.toml.
 */

import * as fs from 'fs';
import * as path from 'path';

let cachedProgramId: string | null = null;

export function getProgramId(): string {
  if (cachedProgramId) return cachedProgramId;

  // 1. Env var: máxima prioridad. Permite apuntar a otro deploy (por ejemplo un
  //    programa redeployado en devnet) sin tocar el IDL versionado.
  if (process.env.SOLANA_PROGRAM_ID) {
    cachedProgramId = process.env.SOLANA_PROGRAM_ID;
    return cachedProgramId;
  }

  // 2. IDL auto-generado (build local) o IDL commiteado
  const idlPaths = [
    path.resolve(__dirname, '../../solana/target/idl/cattle_platform.json'),
    path.resolve(__dirname, '../solana/cattle_platform.idl.json'),
    path.resolve(__dirname, '../../solana/idl/cattle_platform.json'),
  ];

  for (const p of idlPaths) {
    if (fs.existsSync(p)) {
      try {
        const idl = JSON.parse(fs.readFileSync(p, 'utf8'));
        if (idl.address) {
          cachedProgramId = idl.address;
          return cachedProgramId;
        }
      } catch {}
    }
  }

  // 3. Fallback hardcodeado (último recurso)
  cachedProgramId = 'BahSaXBBax99awaWDW9TibDLMUf9xwVU3rPpRmg7uFsR';
  return cachedProgramId;
}

// Para compatibilidad hacia atrás
export const CATTLE_PROGRAM_ID = getProgramId();

export const SEEDS = {
  platform: 'platform_registry',
  policy: 'policy_registry',
  template: 'template_registry',
  project: 'project',
  mint: 'mint',
  metadata: 'metadata',
  campaign: 'campaign',
  campaignPolicy: 'campaign_policy',
  vault: 'vault',
  vaultAuthority: 'vault_authority',
  stats: 'stats',
  position: 'position',
  claim: 'claim',
  schedule: 'schedule',
  scheduleClaim: 'schedule_claim',
  vesting: 'vesting',
  vestingState: 'vesting_state',
} as const;