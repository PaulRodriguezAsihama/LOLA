/**
 * Crea (o promueve) el usuario SUPER inicial.
 *
 *   Nativo:  cd backend && npm run build && node dist/scripts/create-superadmin
 *   Docker:  docker exec -it cattletoken-backend node dist/scripts/create-superadmin
 *
 * Variables opcionales:
 *   SUPERADMIN_EMAIL     (por defecto super@cattletoken.local)
 *   SUPERADMIN_PASSWORD  (si falta, se genera una aleatoria y se muestra una sola vez)
 *
 * No hay contraseñas fijas en el código: el repositorio es público.
 */
import {genSalt, hash} from 'bcryptjs';
import {randomBytes} from 'crypto';
import {CattleTokenApplication} from '../application';
import {UserRole} from '../enums';
import {UserCredentialRepository} from '../repositories/user-credential.repository';
import {UserRepository} from '../repositories/user.repository';

async function main() {
  const email = (process.env.SUPERADMIN_EMAIL ?? 'super@cattletoken.local').trim().toLowerCase();
  const providedPassword = process.env.SUPERADMIN_PASSWORD;
  const password = providedPassword ?? randomBytes(12).toString('base64url');

  const app = new CattleTokenApplication();
  await app.boot();

  const userRepo = await app.getRepository(UserRepository);
  const credRepo = await app.getRepository(UserCredentialRepository);

  const existing = await userRepo.findOne({where: {email}});
  if (existing) {
    await userRepo.updateById(existing.id, {role: UserRole.SUPER, emailVerified: true});
    console.log(`El usuario ${email} ya existía: se aseguró rol SUPER y email verificado.`);
    console.log('Su contraseña no se modificó (usa "Olvidé mi contraseña" si hace falta).');
    process.exit(0);
  }

  const user = await userRepo.create({
    name: 'Super',
    lastName: 'Admin',
    email,
    role: UserRole.SUPER,
    emailVerified: true,
  });
  await credRepo.create({
    userId: user.id,
    password: await hash(password, await genSalt()),
    active: true,
  });

  console.log(`Superadmin creado: ${email}`);
  if (!providedPassword) {
    console.log(`Contraseña generada (guárdala, no se vuelve a mostrar): ${password}`);
  }
  process.exit(0);
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
