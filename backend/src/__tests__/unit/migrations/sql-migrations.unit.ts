import {juggler} from '@loopback/repository';
import {expect, sinon} from '@loopback/testlab';
import {
  MIGRATION_001_STATES,
  runSqlMigrations,
  SqlMigration,
} from '../../../migrations/sql-migrations';
import {
  COLLATERAL_STATES,
  INVESTMENT_STATES,
  SOLANA_CAMPAIGN_STATES,
  TX_STATES,
} from '../../../models';

describe('SQL migrations (unit)', () => {
  describe('migration 001 state snapshot', () => {
    // If a model enum changes, add a new migration that replaces the CHECK
    // (never edit 001) and update this test.
    it('matches the states the models accept today', () => {
      expect([...MIGRATION_001_STATES.campaign]).to.deepEqual([...SOLANA_CAMPAIGN_STATES]);
      expect([...MIGRATION_001_STATES.investment]).to.deepEqual([...INVESTMENT_STATES]);
      expect([...MIGRATION_001_STATES.collateral]).to.deepEqual([...COLLATERAL_STATES]);
      expect([...MIGRATION_001_STATES.tx]).to.deepEqual([...TX_STATES]);
    });
  });

  describe('runSqlMigrations', () => {
    function fakeDataSource(alreadyApplied: string[], failOn?: string) {
      const executed: string[] = [];
      const tx = {commit: sinon.stub().resolves(), rollback: sinon.stub().resolves()};
      const ds = {
        execute: sinon.stub().callsFake(async (sql: string) => {
          executed.push(sql);
          if (failOn && sql.includes(failOn)) throw new Error('boom');
          if (sql.startsWith('SELECT id FROM schema_migrations')) return alreadyApplied.map(id => ({id}));
          return [];
        }),
        beginTransaction: sinon.stub().resolves(tx),
      } as unknown as juggler.DataSource;
      return {ds, executed, tx};
    }

    const migrations: SqlMigration[] = [
      {id: '001-a', description: 'a', statements: ['SQL A1', 'SQL A2']},
      {id: '002-b', description: 'b', statements: ['SQL B1']},
    ];

    it('applies pending migrations in order and records them', async () => {
      const {ds, executed, tx} = fakeDataSource([]);

      const applied = await runSqlMigrations(ds, migrations, () => {});

      expect(applied).to.deepEqual(['001-a', '002-b']);
      const relevant = executed.filter(s => s.startsWith('SQL') || s.startsWith('INSERT'));
      expect(relevant).to.deepEqual(['SQL A1', 'SQL A2', relevant[2], 'SQL B1', relevant[4]]);
      expect(relevant[2]).to.match(/^INSERT INTO schema_migrations/);
      expect(tx.commit.callCount).to.equal(2);
    });

    it('skips migrations already recorded in schema_migrations', async () => {
      const {ds, executed} = fakeDataSource(['001-a']);

      const applied = await runSqlMigrations(ds, migrations, () => {});

      expect(applied).to.deepEqual(['002-b']);
      expect(executed).to.not.containEql('SQL A1');
      expect(executed).to.containEql('SQL B1');
    });

    it('rolls back and stops when a statement fails', async () => {
      const {ds, executed, tx} = fakeDataSource([], 'SQL A2');

      await expect(runSqlMigrations(ds, migrations, () => {})).to.be.rejectedWith(/001-a.*revirtió.*boom/);

      expect(tx.rollback.calledOnce).to.equal(true);
      expect(tx.commit.called).to.equal(false);
      expect(executed).to.not.containEql('SQL B1');
    });
  });
});
