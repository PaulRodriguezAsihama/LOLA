import {Client, expect} from '@loopback/testlab';
import {genSalt, hash} from 'bcryptjs';
import {userCredentialRepository, userRepository} from './repository.helpers';

export const superUser = {
  createdAt: '2024-09-01 21:04:43.000 -0400',
  name: 'Super administrador user',
  email: 'super@example.com',
  password: 'super123',
  role: 'SUPER',
  emailVerified: true,
}

export const adminUser = {
  createdAt: '2024-09-01 21:04:43.000 -0400',
  name: 'Administrador user',
  email: 'admin@example.com',
  password: 'admin123',
  role: 'ADM',
  emailVerified: true,
}

export const normalUser = {
  createdAt: '2024-09-01 21:04:43.000 -0400',
  name: 'Normal user',
  email: 'normal@example.com',
  password: 'normal123',
  role: 'USER',
  emailVerified: true
}

type TestUser = typeof normalUser;

export async function createLoginTestUsers() {
  const superU = await createTestUser(superUser);
  const admin = await createTestUser(adminUser);
  const user = await createTestUser(normalUser);
  return async () => {
    await deleteUsersByIds([superU.user.id, admin.user.id, user.user.id]);
  }
}

export async function createTestUser(testUser: TestUser) {
  const {password, ...userData} = testUser;
  const user = await userRepository.create(userData);
  const hashedPassword = await hash(
    password,
    await genSalt(),
  );
  const credentials = await userCredentialRepository.create({
    active: true,
    userId: user.id,
    password: hashedPassword,
  });
  return {user, credentials};
}

export async function loginAsSuper(client: Client) {
  return login(client, superUser);
}

export async function loginAsAdmin(client: Client) {
  return login(client, adminUser);
}

export async function loginAsUser(client: Client) {
  return login(client, normalUser);
}

export async function login(client: Client, user: {email: string, password: string}) {
  const response = await client
    .post('/users/login')
    .send({email: user.email, password: user.password});
  expect(response.status).to.be.equal(200);

  return response.body.token as string;
}

export async function deleteUsersByIds(
  userIds: string[],
): Promise<void> {
  const query = `
    WITH deleted_user_credentials AS (
        DELETE FROM "usercredential"
        WHERE userid = ANY($1)
    )
    DELETE FROM "user"
    WHERE id = ANY($1);
  ;`;
  try {
    await userRepository.dataSource.execute(query, [userIds]);
  } catch (error) {
    console.warn(error);
    throw error;
  }
}
