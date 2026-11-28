import {genSalt, hash} from 'bcryptjs';
import {User, UserCredential} from '../../models';
import credentialsJson from '../../seed-data/forTest/Credentials.json';
import usersJson from '../../seed-data/forTest/users.json';

import {deleteUsersByIds} from './auth.helpers';
import {userCredentialRepository, userRepository} from './repository.helpers';

export const nonexistentCredential = {
  email: 'never.created@mail.com',
  password: 'passwordWrong',
};

export const anyCredentialsForLogin = {
  email: 'anyEmail@mail.com',
  password: 'anyPassword',
};

export const anyCredentialsForSignup = {
  ...anyCredentialsForLogin,
};

export const anyCredentialsForSignupBySms = {
  ...anyCredentialsForLogin,
  phoneNumber: '+59176227593',
};

export const tooShortPassword = {
  password: 'short',
};

export const invalidFormatEmail = {
  email: 'never.created',
};

export const deletableUsers = {
  testUser: {
    name: 'Adolfo Miranda',
    email: 'sirec.colegios@example.com',
    emailVerified: false,
  } as User,
  testUser2: {
    name: 'Yawar Inti',
    email: 'yawarinti@gmail.com',
    emailVerified: false,
  } as User,
  testAdm: {
    name: 'Adolfo Miranda',
    email: 'testAdm@mail.com',
    emailVerified: false,
    role: 'ADM',
  } as User,
  changeUserData: {
    email: 'changed@email.com',
  },
  verifiedTestUser: {
    name: 'Verified User',
    email: 'verifiedUser@mail.com',
    emailVerified: true,
  }
}

export const anyUuid = 'a1c9ab74-9d48-11ee-b30d-0ea06f75e7ed';
export const userWithIRtoDelete = 'ffdc9138-6f06-47c3-8838-09038ee8259f';

export const userCredentialsWithoutUserId = [
  {
    password: 'password1',
    active: true,
  },
  {
    password: 'password2',
    active: false,
  },
  {
    password: 'password3',
    active: false,
  },
] as Partial<UserCredential>[];

export const tokenForTestUserProfile: string =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImFzZGZhc2RmYXNkZmFzZCIsIm5hbWUiOiJBZG9sZm8gTWlyYW5kYSIsImVtYWlsIjoic2lyZWMuY29sZWdpb3NAZ21haWwuY29tIiwicm9sZSI6ImNsaWVudCIsInR5cGUiOiJjbGllbnQiLCJpYXQiOjE3MDY2MjY0NDYsImV4cCI6MTcwNjYyNjQ1Nn0.1TexY-AjWbcXZy6p5zMbfjDW2x6J1zH_RWFaAXs-V6A';

export const newTestUserData = {
  email: 'testUser@mail.com',
  password: 'password123',
  emailVerified: true,
  role: 'USER',
}

export const userToResetCreds = 'fa03e78f-9a29-4317-bb82-ef037a0d8201';

export function getNullValue(value: string | number | boolean | null | undefined) {
  return (value === null || value === undefined) ? "NULL" : `'${value}'`;
}


export async function deleteAllDeletableUsers() {
  try {
    const userEmails: string[] = [];
    let prop: keyof typeof deletableUsers;
    for (prop in deletableUsers) {
      if (deletableUsers[prop].email)
        userEmails.push(deletableUsers[prop].email);
    }
    const users =
      userEmails.length > 0
        ? await userRepository.find({
          where: {email: {inq: userEmails}},
        })
        : undefined;

    if (users && users.length > 0) {
      const userIdsInDb = users.map(user => user.id);
      await deleteUsersByIds(userIdsInDb);
    }
  } catch (error) {
    console.log('Error: ', error);
  }
}

export function createTestUser(data?: Partial<User>) {
  return userRepository.create({...deletableUsers.testUser, ...data});
}

export async function createVerifiedUser() {
  const user = await userRepository.create(deletableUsers.verifiedTestUser);
  const password = await hash(
    userCredentialsWithoutUserId[0].password!,
    await genSalt(),
  );
  await userCredentialRepository.create({
    active: true,
    userId: user.id,
    password,
  });
  return user;
}

export async function createCredentialsForUserTest() {
  const userInDb = (await userRepository.findOne({
    where: {email: deletableUsers.testUser.email},
  }))!;
  const passwordHashed = await Promise.all(
    userCredentialsWithoutUserId.map(async cred => ({
      ...cred,
      password: await hash(cred.password!, await genSalt()),
    })),
  );

  const userCredentials = passwordHashed.map(
    user => ({...user, userId: userInDb.id}) as UserCredential,
  );
  return userCredentialRepository.createAll(userCredentials);
}


export async function loadUsersFromJson() {
  await userRepository.createAll(
    usersJson.map(user => ({
      ...user,
      name: user.name ?? undefined,
      lastName: user.lastName ?? undefined,
      homeAddress: user.homeAddress ?? undefined,
      countryId: user.countryId ?? undefined,
      region: user.region ?? undefined,
      phone: user.phone ?? undefined,
    }))
  );

  await userCredentialRepository.createAll(credentialsJson);
}

export async function unloadUsersFromJson() {
  await deleteUsersByIds(usersJson.map(u => u.id));
}
