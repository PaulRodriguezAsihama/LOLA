import {expect} from '@loopback/testlab';
import {PgDataSource} from '../../../datasources';
import {deleteFileStoragesById, deleteProjectsById} from '../../../utils/project-deletion';

/**
 * Needs Postgres with the migrated schema (CI: backend-ci.yml), like the other
 * DB-backed unit tests. The query used to reference `solana_project`,
 * `solana_campaign`, ... which do not exist (LoopBack names them
 * `solanaproject`, ...), so deleting any project failed.
 */
describe('project deletion SQL (needs Postgres)', () => {
  const ds = new PgDataSource();
  const missingId = '00000000-0000-0000-0000-000000000000';

  after(async () => ds.disconnect());

  it('deleteProjectsById runs against the real table names', async () => {
    await deleteProjectsById(ds, [missingId]);
  });

  it('deleteProjectsById works inside a transaction', async () => {
    const tx = await ds.beginTransaction({isolationLevel: 'READ COMMITTED'});
    try {
      await deleteProjectsById(ds, [missingId], tx);
      await deleteFileStoragesById(ds, [missingId], tx);
      await tx.commit();
    } catch (error) {
      await tx.rollback();
      throw error;
    }
  });

  it('is a no-op for an empty id list', async () => {
    await deleteProjectsById(ds, []);
    expect(true).to.be.true();
  });
});
