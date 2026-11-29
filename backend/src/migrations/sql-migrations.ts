import {juggler} from '@loopback/repository';

/**
 * Versioned SQL migrations, applied by `node dist/migrate` AFTER LoopBack's
 * autoupdate. autoupdate keeps creating/altering tables, columns, indexes and
 * foreign keys from the models; these cover what it cannot express (CHECK
 * constraints) and future data changes.
 *
 * Do NOT add indexes or foreign keys here: autoupdate drops any index/FK that
 * the models do not declare, on the next run. Declare them in the model
 * (`indexes` with `options: {unique: true}`, `foreignKeys`).
 *
 * Rules:
 *  - Never edit a migration that was already merged: add a new one.
 *  - Each migration runs once, inside a transaction, and is recorded in the
 *    `schema_migrations` table.
 *  - Constraints that existing rows might break are added `NOT VALID`: they are
 *    enforced for every new INSERT/UPDATE, and old rows can be checked later
 *    with `ALTER TABLE ... VALIDATE CONSTRAINT ...`.
 */
export type SqlMigration = {
  id: string;
  description: string;
  statements: string[];
};

const inList = (values: readonly string[]) => values.map(v => `'${v}'`).join(', ');

/** Snapshot of the model enums at the time of migration 001 (see unit test). */
export const MIGRATION_001_STATES = {
  campaign: ['draft', 'collateral_pending', 'active', 'partial_success', 'success', 'settlement_pending', 'settled', 'failed', 'cancelled'],
  investment: ['pending', 'confirmed', 'claimed', 'refunded'],
  collateral: ['pending', 'confirmed', 'released', 'disputed'],
  tx: ['pending', 'confirmed', 'failed', 'dropped', 'expired'],
} as const;

export const SQL_MIGRATIONS: SqlMigration[] = [
  {
    id: '001-solana-state-checks',
    description: 'Solana mirror tables only accept the states the code knows',
    statements: [
      // The API validates states; now the database does too.
      `ALTER TABLE solanacampaign ADD CONSTRAINT solanacampaign_state_check
         CHECK (state IN (${inList(MIGRATION_001_STATES.campaign)})) NOT VALID`,
      `ALTER TABLE solanainvestment ADD CONSTRAINT solanainvestment_status_check
         CHECK (status IN (${inList(MIGRATION_001_STATES.investment)})) NOT VALID`,
      `ALTER TABLE solanacollateral ADD CONSTRAINT solanacollateral_status_check
         CHECK (status IN (${inList(MIGRATION_001_STATES.collateral)})) NOT VALID`,
      `ALTER TABLE solanatx ADD CONSTRAINT solanatx_status_check
         CHECK (status IN (${inList(MIGRATION_001_STATES.tx)})) NOT VALID`,
    ],
  },
];

/**
 * Business keys that must be unique. The models declare them as unique indexes
 * (autoupdate creates those), and migration 001 adds the tx signatures.
 */
export const UNIQUE_BUSINESS_KEYS: {table: string; columns: string[]}[] = [
  {table: 'solanaproject', columns: ['projectid']},
  {table: 'solanacampaign', columns: ['campaignid']},
  {table: 'solanainvestment', columns: ['investmentid']},
  {table: 'solanainvestment', columns: ['txsignature']},
  {table: 'solanacollateral', columns: ['depositid']},
  {table: 'solanacollateral', columns: ['txsignature']},
  {table: 'solanatx', columns: ['txid']},
  {table: 'solanatx', columns: ['signature']},
  {table: 'campaigntemplate', columns: ['templateid', 'version']},
  {table: 'policyregistry', columns: ['policyid', 'version']},
];

type Row = Record<string, unknown>;

/**
 * Before autoupdate turns these indexes into UNIQUE ones, report rows that
 * would make it fail, with a readable message instead of a Postgres error.
 */
export async function findDuplicateBusinessKeys(ds: juggler.DataSource): Promise<string[]> {
  const problems: string[] = [];
  for (const {table, columns} of UNIQUE_BUSINESS_KEYS) {
    const [exists] = (await ds.execute(`SELECT to_regclass('public.${table}') IS NOT NULL AS ok`)) as Row[];
    if (!exists?.ok) continue;
    const cols = columns.join(', ');
    const notNull = columns.map(c => `${c} IS NOT NULL`).join(' AND ');
    const rows = (await ds.execute(
      `SELECT ${cols}, count(*)::int AS n FROM ${table} WHERE ${notNull} GROUP BY ${cols} HAVING count(*) > 1 LIMIT 5`,
    )) as Row[];
    for (const r of rows) {
      problems.push(`${table}(${cols}) = ${columns.map(c => String(r[c])).join(', ')} aparece ${r.n} veces`);
    }
  }
  return problems;
}

/**
 * Business-id foreign keys declared in the Solana models, as
 * [child table, child column, parent table, parent column, constraint].
 */
export const SOLANA_FOREIGN_KEYS: [string, string, string, string, string][] = [
  ['solanacampaign', 'projectid', 'solanaproject', 'projectid', 'solanacampaign_projectid_fkey'],
  ['solanainvestment', 'campaignid', 'solanacampaign', 'campaignid', 'solanainvestment_campaignid_fkey'],
  ['solanacollateral', 'campaignid', 'solanacampaign', 'campaignid', 'solanacollateral_campaignid_fkey'],
];

/**
 * Used by `migrate --rebuild` (which drops every table anyway): LoopBack drops
 * the tables one by one without CASCADE, so any FK (e.g. user → filestorage)
 * makes it fail with "cannot drop table ... because other objects depend on it".
 * autoupdate recreates the FKs declared in the models right after.
 */
export async function dropAllForeignKeys(ds: juggler.DataSource): Promise<void> {
  const fks = (await ds.execute(
    `SELECT conrelid::regclass::text AS tbl, conname FROM pg_constraint
      WHERE contype = 'f' AND connamespace = 'public'::regnamespace`,
  )) as Row[];
  for (const fk of fks) {
    await ds.execute(`ALTER TABLE ${String(fk.tbl)} DROP CONSTRAINT IF EXISTS "${String(fk.conname)}"`);
  }
}

/** Rows whose parent business id does not exist (autoupdate could not add the FK). */
export async function findOrphanRows(ds: juggler.DataSource): Promise<string[]> {
  const problems: string[] = [];
  for (const [child, col, parent, parentCol] of SOLANA_FOREIGN_KEYS) {
    const [both] = (await ds.execute(
      `SELECT to_regclass('public.${child}') IS NOT NULL AND to_regclass('public.${parent}') IS NOT NULL AS ok`,
    )) as Row[];
    if (!both?.ok) continue;
    const rows = (await ds.execute(
      `SELECT c.${col} AS key, count(*)::int AS n FROM ${child} c
         LEFT JOIN ${parent} p ON p.${parentCol} = c.${col}
        WHERE c.${col} IS NOT NULL AND p.${parentCol} IS NULL
        GROUP BY c.${col} LIMIT 5`,
    )) as Row[];
    for (const r of rows) {
      problems.push(`${child}.${col} = ${String(r.key)} (${r.n} filas) no existe en ${parent}.${parentCol}`);
    }
  }
  return problems;
}

/** Apply pending migrations in order. Returns the ids that were applied now. */
export async function runSqlMigrations(
  ds: juggler.DataSource,
  migrations: SqlMigration[] = SQL_MIGRATIONS,
  log: (msg: string) => void = console.log,
): Promise<string[]> {
  await ds.execute(`CREATE TABLE IF NOT EXISTS schema_migrations (
    id varchar(100) PRIMARY KEY,
    description text,
    applied_at timestamptz NOT NULL DEFAULT now()
  )`);
  const done = new Set(((await ds.execute('SELECT id FROM schema_migrations')) as Row[]).map(r => String(r.id)));

  const applied: string[] = [];
  for (const migration of migrations) {
    if (done.has(migration.id)) continue;
    const tx = await ds.beginTransaction({isolationLevel: 'READ COMMITTED'});
    try {
      for (const statement of migration.statements) {
        await ds.execute(statement, [], {transaction: tx});
      }
      await ds.execute(
        'INSERT INTO schema_migrations (id, description) VALUES ($1, $2)',
        [migration.id, migration.description],
        {transaction: tx},
      );
      await tx.commit();
      applied.push(migration.id);
      log(`✓ Migración SQL ${migration.id}: ${migration.description}`);
    } catch (error) {
      await tx.rollback();
      const msg = error instanceof Error ? error.message : String(error);
      throw new Error(`La migración SQL ${migration.id} falló y se revirtió: ${msg}`);
    }
  }
  return applied;
}
