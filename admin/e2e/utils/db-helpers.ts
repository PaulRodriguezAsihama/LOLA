/**
 * Database helpers for direct PostgreSQL assertions in E2E tests.
 * Used to verify backend state matches on-chain state after indexer sync.
 *
 * NOTE: LoopBack 4 stores all table/column names in lowercase in PostgreSQL.
 */

import { Client } from 'pg';

export interface DbConnection {
  client: Client;
  connected: boolean;
}

/**
 * Create a connection to the PostgreSQL database.
 */
export async function connectDb(): Promise<DbConnection> {
  const client = new Client({
    connectionString: process.env.POSTGRES_URL || 'postgresql://postgres:postgres123@localhost:5432/potosi',
  });

  await client.connect();
  return { client, connected: true };
}

/**
 * Close the database connection.
 */
export async function disconnectDb(conn: DbConnection): Promise<void> {
  if (conn.connected) {
    await conn.client.end();
    conn.connected = false;
  }
}

/**
 * Query a Solana project from the database by projectId.
 */
export async function queryProject(
  conn: DbConnection,
  projectId: string
): Promise<Record<string, any> | null> {
  const result = await conn.client.query(
    'SELECT * FROM solanaproject WHERE projectid = $1',
    [projectId]
  );
  return result.rows[0] || null;
}

/**
 * Query a Solana campaign from the database by campaignId.
 */
export async function queryCampaign(
  conn: DbConnection,
  campaignId: string
): Promise<Record<string, any> | null> {
  const result = await conn.client.query(
    'SELECT * FROM solanacampaign WHERE campaignid = $1',
    [campaignId]
  );
  return result.rows[0] || null;
}

/**
 * Query investments for a campaign from the database.
 */
export async function queryInvestments(
  conn: DbConnection,
  campaignId: string
): Promise<Record<string, any>[]> {
  const result = await conn.client.query(
    'SELECT * FROM solanainvestment WHERE campaignid = $1 ORDER BY createdat ASC',
    [campaignId]
  );
  return result.rows;
}

/**
 * Query collateral deposits for a campaign from the database.
 */
export async function queryCollateral(
  conn: DbConnection,
  campaignId: string
): Promise<Record<string, any>[]> {
  const result = await conn.client.query(
    'SELECT * FROM solanacollateral WHERE campaignid = $1 ORDER BY createdat ASC',
    [campaignId]
  );
  return result.rows;
}

/**
 * Query transactions for a reference (e.g., campaign, project) from the database.
 */
export async function queryTransactions(
  conn: DbConnection,
  referenceType: string,
  referenceId: string
): Promise<Record<string, any>[]> {
  const result = await conn.client.query(
    'SELECT * FROM solanatx WHERE referencetype = $1 AND referenceid = $2 ORDER BY createdat ASC',
    [referenceType, referenceId]
  );
  return result.rows;
}

/**
 * Check if indexer has synced a specific reference.
 * Returns true if at least one confirmed transaction exists for the reference.
 */
export async function isIndexerSynced(
  conn: DbConnection,
  referenceType: string,
  referenceId: string
): Promise<boolean> {
  const result = await conn.client.query(
    'SELECT COUNT(*) as count FROM solanatx WHERE referencetype = $1 AND referenceid = $2 AND status = $3',
    [referenceType, referenceId, 'confirmed']
  );
  return parseInt(result.rows[0].count, 10) > 0;
}
