import {CattleTokenApplication} from '../application';
import {UserRepository} from '../repositories/user.repository';
import {UserCredentialRepository} from '../repositories/user-credential.repository';
import {genSalt, hash} from 'bcryptjs';

async function main() {
  const app = new CattleTokenApplication({rest: {host: '0.0.0.0', port: 5011}});
  await app.boot();

  const userRepo = await app.getRepository(UserRepository);
  const credRepo = await app.getRepository(UserCredentialRepository);

  const existingOld = await userRepo.findOne({where: {email: 'super@localhost'}});
  if (existingOld) {
    await credRepo.deleteAll({userId: existingOld.id});
    await userRepo.deleteById(existingOld.id);
    console.log('Superadmin anterior eliminado:', existingOld.email);
  }

  const existing = await userRepo.findOne({where: {email: 'super@localhost.com'}});
  if (existing) {
    console.log('Superadmin ya existe:', existing.email);
    process.exit(0);
  }

  const user = await userRepo.create({
    name: 'Super Admin Local',
    email: 'super@localhost.com',
    role: 'SUPER',
    emailVerified: true,
  });

  const hashed = await hash('super123', await genSalt());
  await credRepo.create({
    userId: user.id,
    password: hashed,
    active: true,
  });

  console.log('Superadmin creado:', user.email);
  process.exit(0);
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
