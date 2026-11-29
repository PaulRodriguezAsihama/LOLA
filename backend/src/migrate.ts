import {juggler} from '@loopback/repository';
import {CattleTokenApplication} from './application';
import {
  dropAllForeignKeys,
  findDuplicateBusinessKeys,
  findOrphanRows,
  runSqlMigrations,
} from './migrations/sql-migrations';
import {CountryRepository} from './repositories';
import countries from './seed-data/forProd/countries.json';

export async function migrate(args: string[]) {
  const existingSchema = args.includes('--rebuild') ? 'drop' : 'alter';
  console.log('Migrating schemas (%s existing schema)', existingSchema);

  const app = new CattleTokenApplication();
  await app.boot();
  const ds = await app.get<juggler.DataSource>('datasources.pg');

  if (existingSchema === 'alter') {
    // autoupdate makes the business keys UNIQUE and adds foreign keys between
    // them; explain bad rows clearly instead of failing with a raw Postgres error.
    const problems = [...(await findDuplicateBusinessKeys(ds)), ...(await findOrphanRows(ds))];
    if (problems.length > 0) {
      console.error(
        'No se puede migrar: hay filas repetidas o huérfanas en las tablas de Solana.\n  - ' +
          problems.join('\n  - ') +
          '\nCorrige o borra esas filas (o usa `node dist/migrate --rebuild` en una base de desarrollo) y vuelve a migrar.',
      );
      process.exit(1);
    }
  } else {
    // --rebuild drops and recreates the model tables: remove the FKs that would
    // block those DROPs, and forget applied SQL migrations so they replay.
    await dropAllForeignKeys(ds);
    await ds.execute('DROP TABLE IF EXISTS schema_migrations');
  }

  await app.migrateSchema({
    existingSchema, models: [
      'FileStorage',
      'Country',
      'User',
      'UserCredential',
      'IdentityRequest',
      'IdentityFile',
      'Company',
      'Location',
      'Channel',
      'ColorPalette',
      'Font',
      'Project',
      'Campaign',
      'CampaignFileStorage',
      'Milestone',
      'Payment',
      'PeriodicPayment',
      'TeamMember',
      'CompanyChannel',
      'UserChannel',
      'CompanyFileStorage',
      'CompanyLocation',
      'ProjectLocation',
      'Audit',
      'Token',
      'ProjectFileStorage',
      'New',
      'NewFileStorage',
      'Wallet',
      'Visit',
      'PlatformRegistry',
      'PolicyRegistry',
      'CampaignTemplate',
      'SolanaProject',
      'SolanaCampaign',
      'SolanaCollateral',
      'SolanaInvestment',
      'SolanaTx'
    ]
  });

  // What autoupdate cannot express (CHECK constraints, data changes).
  await runSqlMigrations(ds);

  if (process.env.SEED_LOCAL_COUNTRIES === 'true') {
    const countryRepository = await app.getRepository(CountryRepository);
    if (!(await countryRepository.count()).count) {
      await countryRepository.createAll(countries);
    }
  }

  // Connectors usually keep a pool of opened connections,
  // this keeps the process running even after all work is done.
  // We need to exit explicitly.
  process.exit(0);
}

migrate(process.argv).catch(err => {
  console.error('Cannot migrate database schema', err);
  process.exit(1);
});
