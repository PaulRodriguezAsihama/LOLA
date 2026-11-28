import {CattleTokenApplication} from './application';
import {CountryRepository} from './repositories';
import countries from './seed-data/forProd/countries.json';

export async function migrate(args: string[]) {
  const existingSchema = args.includes('--rebuild') ? 'drop' : 'alter';
  console.log('Migrating schemas (%s existing schema)', existingSchema);

  const app = new CattleTokenApplication();
  await app.boot();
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
