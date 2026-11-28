import {ResponsesObject} from '@loopback/rest';
import {Client, expect, sinon} from '@loopback/testlab';
import _ from 'lodash';
import {CattleTokenApplication} from '../../application';
import {
  changePasswordResponse,
  getUsersIdResponse,
  myselfResponse,
  patchUsersIdResponse,
  qUsers,
  usersResponse,
  whoAmIResponse,
} from '../../controllers/responses/user.response';
import {FileStorage, User, UserCredential} from '../../models';
import {LocalStorageService} from '../../services/local-storage.service';
import {CustomJwtService} from '../../services/custom-jwt.service';
import {
  CustomUser,
  CustomUserService,
} from '../../services/custom-user.service';
import {TOKEN_SECRET} from '../../utils/others';
import {adminUser, createLoginTestUsers, deleteUsersByIds, loginAsAdmin, loginAsSuper, loginAsUser} from '../helpers/auth.helpers';
import {projectRepository, userRepository} from '../helpers/repository.helpers';
import {
  errorResponseBody,
  setupApplication,
  validatePaginated,
  validateResponseSchema
} from '../helpers/test-helper';
import {loadFileStoragesFromJson, loadVerificationsFromJson, unloadFileStoragesFromJson, unloadVerificationsFromJson} from '../helpers/user-verification.helper';
import {
  anyUuid,
  createCredentialsForUserTest,
  createTestUser,
  deletableUsers,
  deleteAllDeletableUsers,
  loadUsersFromJson,
  newTestUserData,
  unloadUsersFromJson,
  userCredentialsWithoutUserId,
  userToResetCreds,
  userWithIRtoDelete,
} from '../helpers/user.helper';

describe('User Auth (acceptance)', () => {
  let app: CattleTokenApplication;
  let client: Client;
  let activeCredential: Partial<UserCredential> | undefined;
  let inactiveCredential: Partial<UserCredential> | undefined;
  let localStorageServiceMock: sinon.SinonStubbedInstance<LocalStorageService>;

  let deleteTestUsers: () => Promise<void>;
  let normalToken: string;
  let superToken: string;
  let adminToken: string;
  let token: string;
  let user: User;
  const routes = {
    login: '/users/login',
    whoAmI: '/whoAmI',
    qUsers: '/users/count',
    users: '/users',
    myself: '/myself',
    changePassword: '/change-password',
    resetCredentials: '/users/reset-credentials/'
  };
  before(async () => {
    ({app, client} = await setupApplication());
    await cleanupBeforeAll();
    deleteTestUsers = await createLoginTestUsers();
    normalToken = await loginAsUser(client);
    superToken = await loginAsSuper(client);
    adminToken = await loginAsAdmin(client);

    localStorageServiceMock = sinon.createStubInstance(LocalStorageService);
    localStorageServiceMock.uploadAndRegisterFile.resolves([
      {id: '0be3f0fd-df8c-46bc-a5ad-2288a02a93e4'} as FileStorage
    ])
    localStorageServiceMock.deleteFiles.resolves();

    app.bind('services.LocalStorageService').to(localStorageServiceMock);

    activeCredential = userCredentialsWithoutUserId.find(
      credential => credential.active,
    );
    inactiveCredential = userCredentialsWithoutUserId.find(
      credential => !credential.active,
    );

    await unloadUsersFromJson();
    await loadFileStoragesFromJson();
    await loadUsersFromJson();
    await loadVerificationsFromJson();
  });
  after(async () => {
    await deleteTestUsers();
    await unloadVerificationsFromJson();
    await unloadUsersFromJson();
    await unloadFileStoragesFromJson();
    await cleanupAfterAll();
    await app.stop();
  });

  const {testUser, changeUserData} = deletableUsers;

  describe(`Route: ${routes.whoAmI}`, () => {
    before(cleanupBeforeAll);
    after(cleanupAfterAll);
    // it('For invalid common request', async () => {
    //   await commonTest(routes.whoAmI);
    // });

    it('For invalid token', async () => {
      await client
        .get(routes.whoAmI)
        .set('Authorization', `Bearer anytoken`)
        .expect(401);
    });

    it('For token expired', async () => {
      const customJwtService = new CustomJwtService(
        TOKEN_SECRET,
        '0',
      );
      const customUserService = new CustomUserService(
        userRepository,
        projectRepository,
        TOKEN_SECRET,
        '0',
      );
      const userProfile = customUserService.convertToUserProfile(
        user as unknown as CustomUser,
      );
      const tokenExpired = await customJwtService.generateToken(userProfile);
      await client
        .get(routes.whoAmI)
        .set('Authorization', `Bearer ${tokenExpired}`)
        .expect(401, errorResponseBody(whoAmIResponse, 401));
    });

    it('For valid token', async () => {
      const resp = await client
        .get(routes.whoAmI)
        .set('Authorization', `Bearer ${token}`);
      expect(resp.body.id).to.be.equal(user.id);
      await validateResponseSchema(resp.body, whoAmIResponse, 200);
    });
  });

  describe(`Route: ${routes.qUsers}`, () => {
    it('For invalid common request', async () => {
      await commonTest(routes.qUsers, qUsers);
    });

    it('Valid where', async () => {
      await client
        .get(routes.qUsers)
        .set('Authorization', `Bearer ${token}`)
        .send({where: {name: testUser.name}})
        .expect(200)
        .expect(async res => {
          await validateResponseSchema(res, qUsers, 200);
        });
    });
  });

  describe(`Route: ${routes.users}`, () => {
    it('For invalid common request', async () => {
      await commonTest(routes.users, usersResponse);
    });

    it('Invalid authorization for normal users', async () => {
      await client
        .get(routes.users)
        .set('Authorization', `Bearer ${token}`)
        .send({where: {name: testUser.name}})
        .expect(403, errorResponseBody(usersResponse, 403));
    });

    it('Should success retrieve paginated users for admin', async () => {
      await client
        .get(routes.users)
        .auth(adminToken, {type: 'bearer'})
        .expect(200)
        .expect(async res => {
          validatePaginated(res);
        });
    });

    it('Should success retrieve paginated users for super admin', async () => {
      await client
        .get(routes.users)
        .auth(superToken, {type: 'bearer'})
        .expect(200)
        .expect(async res => {
          validatePaginated(res);
        });
    });

    it('Should get 10 items by default', async () => {
      await client
        .get(routes.users)
        .auth(adminToken, {type: 'bearer'})
        .expect(200)
        .expect(async res => {
          expect(res.body.data.length <= 10);
          expect(res.body.pageSize).to.equal(10);
        });
    });

    it('Should sucessfully apply limit filter', async () => {
      const filter = JSON.stringify({limit: 5});
      await client
        .get(routes.users)
        .auth(adminToken, {type: 'bearer'})
        .query({filter})
        .expect(200)
        .expect(async res => {
          expect(res.body.data.length <= 5);
          expect(res.body.pageSize).to.equal(5);
        });
    });

    it('Should sucessfully apply where filter', async () => {
      const filter = JSON.stringify({where: {region: 'Barbuda'}});
      await client
        .get(routes.users)
        .auth(adminToken, {type: 'bearer'})
        .query({filter})
        .expect(200)
        .expect(async res => {
          expect(res.body.data).not.be.null();
          res.body.data.map((u: User) => {
            expect(u.region).to.equal('Barbuda');
          })
        });
    });

    it('Should return empty with invalid where filter', async () => {
      const filter = JSON.stringify({where: {region: 'No existing'}});
      await client
        .get(routes.users)
        .auth(adminToken, {type: 'bearer'})
        .query({filter})
        .expect(200)
        .expect(async res => {
          expect(res.body.data.length).to.equal(0);
          expect(res.body.count).to.equal(0);
        });
    });

    it('Should sucessfully apply include filter', async () => {
      const filter = JSON.stringify({include: ['identityRequests']});
      await client
        .get(routes.users)
        .auth(adminToken, {type: 'bearer'})
        .query({filter})
        .expect(200)
        .expect(async res => {
          expect(res.body.data).not.be.null();
          res.body.data.map((u: User) => {
            expect(u.identityRequests).not.be.null();
          })
        });
    });
  })

  describe(`Route GET: ${routes.users}/{id}`, () => {
    before(cleanupBeforeAll);
    after(cleanupAfterAll);

    it('For invalid common request', async () => {
      await commonTest(`${routes.users}/${user.id}`, getUsersIdResponse);
    });

    it('User ID does not exist', async () => {
      await client
        .get(`${routes.users}/${anyUuid}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404)
        .expect(async res => {
          await validateResponseSchema(res, getUsersIdResponse, 404);
        });
    });

    it('User  exist', async () => {
      await client
        .get(`${routes.users}/${user.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect(async res => {
          await validateResponseSchema(res, getUsersIdResponse, 200);
        });
    });
  });

  describe(`Route: ${routes.myself}`, () => {
    before(cleanupBeforeAll);
    after(cleanupAfterAll);

    it('Unauthorized change of a protected property', async () => {
      await client
        .patch(routes.myself)
        .set('Authorization', `Bearer ${token}`)
        .send({emailVerified: true})
        .expect(422)
        .expect(res => {
          expect(res.body).to.containDeep(
            errorResponseBody(myselfResponse, 422),
          );
        });
    });
    it('Duplicated change of email', async () => {
      await client
        .patch(routes.myself)
        .set('Authorization', `Bearer ${token}`)
        .send({email: adminUser.email})
        .expect(400)
        .expect(async res => {
          await validateResponseSchema(res, myselfResponse, 400);
        });
    });
    it('Authorized change of a property email', async () => {
      await client
        .patch(routes.myself)
        .send({email: changeUserData.email})
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect(async res => {
          await validateResponseSchema(res, myselfResponse, 200);
        });
    });
  });

  describe(`Route: ${routes.users}/{id}`, () => {
    before(cleanupBeforeAll);
    after(cleanupAfterAll);

    it('Unauthorized change of a protected property', async () => {
      await client
        .patch(`${routes.users}/${user.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({id: anyUuid})
        .expect(422)
        .expect(res => {
          expect(res.body).to.containDeep(
            errorResponseBody(patchUsersIdResponse, 422),
          );
        });
    });
    it('Change from an USER role', async () => {
      await client
        .patch(`${routes.users}/${user.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({email: changeUserData.email})
        .expect(403, errorResponseBody(patchUsersIdResponse, 403));
    });
    it('Authorized change from ADM user of a property email', async () => {
      await client
        .patch(`${routes.users}/${user.id}`)
        .send({email: changeUserData.email})
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect(async res => {
          await validateResponseSchema(res, patchUsersIdResponse, 200);
        });
    });
  });

  describe(`Route: ${routes.changePassword}`, () => {
    before(cleanupBeforeAll);
    after(cleanupAfterAll);
    const newPassword = 'newPassword';

    it('Old password wrong', async () => {
      await client
        .post(routes.changePassword)
        .send({
          oldPassword: 'changed@email.com',
          newPassword: 'newchanged@email.com',
        })
        .set('Authorization', `Bearer ${token}`)
        .expect(401, errorResponseBody(changePasswordResponse, 401));

      await client
        .post(routes.changePassword)
        .send({
          oldPassword: inactiveCredential?.password,
          newPassword: 'newchanged@email.com',
        })
        .set('Authorization', `Bearer ${token}`)
        .expect(401, errorResponseBody(changePasswordResponse, 401));
    });

    it('Should throw 422 for password with spaces', async () => {
      await client
        .post(routes.changePassword)
        .send({
          oldPassword: activeCredential?.password,
          newPassword: '             ',
        })
        .set('Authorization', `Bearer ${token}`)
        .expect(422);
    });

    it('Should throw 422 for no ascii characters password', async () => {
      await client
        .post(routes.changePassword)
        .send({
          oldPassword: activeCredential?.password,
          newPassword: '😀😀😀😀😀😀😀😀😀😀😀',
        })
        .set('Authorization', `Bearer ${token}`)
        .expect(422);
    });

    it('Should throw 422 for password with more 40 characters', async () => {
      await client
        .post(routes.changePassword)
        .send({
          oldPassword: activeCredential?.password,
          newPassword: '2'.repeat(41),
        })
        .set('Authorization', `Bearer ${token}`)
        .expect(422);
    });

    it('Old credentials should be inactive after successful update', async () => {
      await client
        .post(routes.changePassword)
        .send({oldPassword: activeCredential?.password, newPassword})
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect(async res => {
          await validateResponseSchema(res, changePasswordResponse, 200);
        });

      await client
        .post(routes.changePassword)
        .send({
          oldPassword: activeCredential?.password,
          newPassword: 'otherNewPassword',
        })
        .set('Authorization', `Bearer ${token}`)
        .expect(401, errorResponseBody(changePasswordResponse, 401));
    });
    it('New credential updated', async () => {
      await client
        .post(routes.changePassword)
        .send({oldPassword: newPassword, newPassword: 'otherNewPassword'})
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
        .expect(async res => {
          await validateResponseSchema(res, changePasswordResponse, 200);
        });
      //Should not update already used password
      await client
        .post(routes.changePassword)
        .send({oldPassword: 'otherNewPassword', newPassword})
        .set('Authorization', `Bearer ${token}`)
        .expect(400)
    });
  });

  describe(`Route DELETE: ${routes.users}/{id}/identityRequest`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .del(routes.users + `/${userWithIRtoDelete}/identityRequest`)
        .expect(401)
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .del(routes.users + `/${userWithIRtoDelete}/identityRequest`)
        .auth(normalToken, {type: 'bearer'})
        .expect(403)
    });

    it('Should throw 403 for admin users', async () => {
      await client
        .del(routes.users + `/${userWithIRtoDelete}/identityRequest`)
        .auth(adminToken, {type: 'bearer'})
        .expect(403)
    });

    it('Should throw 400 for invalid id', async () => {
      await client
        .del(routes.users + '/invalid-id/identityRequest')
        .auth(superToken, {type: 'bearer'})
        .expect(400)
    });

    it('Should delete all user verifications', async () => {
      await client
        .del(routes.users + `/${userWithIRtoDelete}/identityRequest`)
        .auth(superToken, {type: 'bearer'})
        .expect(204);

      const identityRequest = await userRepository.identityRequests(userWithIRtoDelete).find();
      expect(identityRequest).be.empty();
    });
  });

  describe(`Route POST: ${routes.users}`, () => {
    const usersToDelete: string[] = [];

    after(async () => {
      await deleteUsersByIds(usersToDelete);
    })

    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .post(routes.users)
        .send(newTestUserData)
        .expect(401)
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .post(routes.users)
        .send(newTestUserData)
        .auth(normalToken, {type: 'bearer'})
        .expect(403)
    });

    it('Should throw 403 for admin users', async () => {
      await client
        .post(routes.users)
        .send(newTestUserData)
        .auth(adminToken, {type: 'bearer'})
        .expect(403)
    });

    it('Should throw 422 for data without email', async () => {
      await client
        .post(routes.users)
        .send(_.omit(newTestUserData, 'email'))
        .auth(superToken, {type: 'bearer'})
        .expect(422)
    });

    it('Should throw 422 for data without password', async () => {
      await client
        .post(routes.users)
        .send(_.omit(newTestUserData, 'password'))
        .auth(superToken, {type: 'bearer'})
        .expect(422)
    });

    it('Should throw 422 for data without role', async () => {
      await client
        .post(routes.users)
        .send(_.omit(newTestUserData, 'role'))
        .auth(superToken, {type: 'bearer'})
        .expect(422)
    });

    it('Should throw 422 for data with invalid role', async () => {
      await client
        .post(routes.users)
        .send({...newTestUserData, role: 'DRIVER'})
        .auth(superToken, {type: 'bearer'})
        .expect(422)
    });

    it('Should throw 422 for data without emailVerified', async () => {
      await client
        .post(routes.users)
        .send(_.omit(newTestUserData, 'emailVerified'))
        .auth(superToken, {type: 'bearer'})
        .expect(422)
    });

    it('Should successfully create a loggable user', async () => {
      await client
        .post(routes.users)
        .send(newTestUserData)
        .auth(superToken, {type: 'bearer'})
        .expect(200)
        .expect(resp => {
          expect(resp.body).not.be.null();
          usersToDelete.push(resp.body.id);
        });

      await client
        .post(routes.login)
        .send({email: newTestUserData.email, password: newTestUserData.password})
        .expect(200);
    });
  });

  describe(`Route GET: ${routes.resetCredentials}{id}`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .get(routes.resetCredentials + userToResetCreds)
        .expect(401)
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .get(routes.resetCredentials + userToResetCreds)
        .auth(normalToken, {type: 'bearer'})
        .expect(403)
    });

    it('Should throw 403 for admin users', async () => {
      await client
        .get(routes.resetCredentials + userToResetCreds)
        .auth(adminToken, {type: 'bearer'})
        .expect(403)
    });

    it('Should throw 400 for invalid format id', async () => {
      await client
        .get(routes.resetCredentials + 'invalid-format-id')
        .auth(superToken, {type: 'bearer'})
        .expect(400)
    });

    it('Should sucessfully reset user credentials', async () => {
      await client
        .get(routes.resetCredentials + userToResetCreds)
        .auth(superToken, {type: 'bearer'})
        .expect(204);

      const userCredentials = await userRepository.findCredentials(userToResetCreds);
      expect(userCredentials).to.have.length(1);
      expect(userCredentials![0].active).to.be.true();
    });
  });

  async function cleanupBeforeAll() {
    await deleteAllDeletableUsers();
    await createTestUser();
    await createCredentialsForUserTest();
    await userRepository.updateAll({emailVerified: true}, {email: testUser.email});
    user = (await userRepository.findOne({where: {email: testUser.email}}))!;

    ({
      body: {token},
    } = await client.post(routes.login).send({
      email: testUser.email,
      password: activeCredential?.password,
    }));
  }

  async function cleanupAfterAll() {
    await deleteAllDeletableUsers();
    sinon.restore();
  }

  async function commonTest(route: string, response: ResponsesObject) {
    await client.get(route).expect(401, errorResponseBody(response, 401));
    await client
      .get(route)
      .send({any: 'any_val'})
      .expect(401, errorResponseBody(response, 401));
    // await client.get(routes.whoAmI).set('Authorization', `Bearer ${token}`).send({any: 'any_val'}).expect(401);
  }
});
