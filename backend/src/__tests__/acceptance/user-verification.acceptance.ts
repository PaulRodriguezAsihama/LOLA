/* eslint-disable @typescript-eslint/no-unused-vars */
import {Client, expect, sinon} from '@loopback/testlab';
import _ from 'lodash';
import {CattleTokenApplication} from '../../application';
import {UserRole} from '../../enums';
import {FileStorage, IdentityRequest} from '../../models';
import {LocalStorageService} from '../../services/local-storage.service';
import {createLoginTestUsers, loginAsAdmin, loginAsSuper, loginAsUser} from '../helpers/auth.helpers';
import {setupApplication} from '../helpers/test-helper';
import {countryUSAId, countryWithouRegions, deleteIdentityRequestsById, fakeFilePath, loadFileStoragesFromJson, loadVerificationsFromJson, noExistingCountryId, noExistingUserId, rejectedUserId, testUserData, unloadFileStoragesFromJson, unloadVerificationsFromJson, userTochangeRole, userToVerifyId, userWithoutRequestsId} from '../helpers/user-verification.helper';
import {loadUsersFromJson, unloadUsersFromJson} from '../helpers/user.helper';

describe('User Verification (acceptance)', () => {
  let app: CattleTokenApplication;
  let client: Client;
  let deleteTestUsers: () => Promise<void>;
  let superToken: string;
  let adminToken: string;
  let userToken: string;

  let localStorageServiceMock: sinon.SinonStubbedInstance<LocalStorageService>;

  const routes = {
    requestVerification: '/users/request-verification',
    userVerify: '/users/verify/',
    updateRole: '/users/role/',
  };

  before(async () => {
    ({app, client} = await setupApplication());
    deleteTestUsers = await createLoginTestUsers();
    superToken = await loginAsSuper(client);
    adminToken = await loginAsAdmin(client);
    userToken = await loginAsUser(client);

    localStorageServiceMock = sinon.createStubInstance(LocalStorageService);
    localStorageServiceMock.uploadAndRegisterFile.resolves([
      {id: '0be3f0fd-df8c-46bc-a5ad-2288a02a93e4'} as FileStorage
    ])
    localStorageServiceMock.deleteFiles.resolves();

    app.bind('services.LocalStorageService').to(localStorageServiceMock);

    await loadFileStoragesFromJson();
    await loadUsersFromJson();
    await loadVerificationsFromJson();
  });
  after(async () => {
    await deleteTestUsers();
    await unloadVerificationsFromJson();
    await unloadUsersFromJson();
    await unloadFileStoragesFromJson();
    await app.stop();
  });

  describe(`Route POST ${routes.requestVerification}`, () => {
    let identitiesToDelete: string[] = [];

    after(async () => {
      await deleteIdentityRequestsById(identitiesToDelete);
      identitiesToDelete = [];
    })

    it('Should successfully createa a new identity request', async () => {
      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(testUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(200)
        .expect(resp => {
          expect(resp.body).not.be.null();
          expect(resp.body.identityRequests.length).to.greaterThan(0);
          identitiesToDelete.push(...resp.body.identityRequests.map((ir: IdentityRequest) => ir.id));
        });
    });

    it('Should trow 401 without token', async () => {
      await client
        .post(routes.requestVerification)
        .expect(401);
    });

    it('Should trow 422 without userData', async () => {
      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with empty userData', async () => {
      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify({}))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 without backDocument', async () => {
      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(testUserData))
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 without frontDocument', async () => {
      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(testUserData))
        .attach('backDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 without selfie', async () => {
      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(testUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .expect(422);
    });

    it('Should trow 400 with more tha one backDocument files', async () => {
      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify({}))
        .attach('backDocument', fakeFilePath)
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(400);
    });

    it('Should trow 400 with more tha one frontDocument files', async () => {
      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify({}))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(400);
    });

    it('Should trow 400 with more tha one selfie files', async () => {
      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify({}))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(400);
    });

    it('Should trow 422 without name', async () => {
      const {name, ...invalidUserData} = testUserData;

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with less 3 characters name', async () => {
      const invalidUserData = {...testUserData, name: 'Jo'};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with more 64 characters name', async () => {
      const invalidUserData = {...testUserData, name: 'F'.repeat(65)};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with no letters only name', async () => {
      const invalidUserData = {...testUserData, name: 'Fern@ando45'};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 without lastName', async () => {
      const {lastName, ...invalidUserData} = testUserData;

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with less 3 characters lastName', async () => {
      const invalidUserData = {...testUserData, lastName: 'Jo'};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with more 64 characters lastName', async () => {
      const invalidUserData = {...testUserData, lastName: 'F'.repeat(65)};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with no letters only lastName', async () => {
      const invalidUserData = {...testUserData, lastName: 'Fern@andez45'};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 without homeAddress', async () => {
      const {homeAddress, ...invalidUserData} = testUserData;

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with less 5 characters homeAddress', async () => {
      const invalidUserData = {...testUserData, homeAddress: 'Jo'};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with more 128 characters homeAddress', async () => {
      const invalidUserData = {...testUserData, homeAddress: 'F'.repeat(129)};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 without countryId', async () => {
      const {countryId, ...invalidUserData} = testUserData;

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with invalid uuid format countryId', async () => {
      const invalidUserData = {...testUserData, countryId: 'invalid-uuid'};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with no existing countryId', async () => {
      const invalidUserData = {...testUserData, countryId: noExistingCountryId};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should successfully register without region for country witout regions', async () => {
      const invalidUserData = {...testUserData, countryId: countryWithouRegions};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(_.omit(invalidUserData, 'region')))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(200)
        .expect(resp => {
          expect(resp.body).not.be.null();
          expect(resp.body.identityRequests.length).to.greaterThan(0);
          identitiesToDelete.push(...resp.body.identityRequests.map((ir: IdentityRequest) => ir.id));
        });
    });


    it('Should trow 422 without region and country with regions', async () => {
      const {region, ...invalidUserData} = testUserData;

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with invalid region for country', async () => {
      const invalidUserData = {...testUserData, countryId: countryUSAId, region: 'Beni'};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 without phone', async () => {
      const {phone, ...invalidUserData} = testUserData;

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with less 6 characters phone', async () => {
      const invalidUserData = {...testUserData, phone: '+1234'};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with more 32 characters phone', async () => {
      const invalidUserData = {...testUserData, phone: '+' + '7'.repeat(33)};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 without documentType', async () => {
      const {documentType, ...invalidUserData} = testUserData;

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with no enumerated documentType', async () => {
      const invalidUserData = {...testUserData, documentType: 'cedula'};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 without documentNumber', async () => {
      const {documentNumber, ...invalidUserData} = testUserData;

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with less 4 characters documentNumber', async () => {
      const invalidUserData = {...testUserData, documentNumber: '213'};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });

    it('Should trow 422 with more 16 characters documentNumber', async () => {
      const invalidUserData = {...testUserData, documentNumber: '2'.repeat(17)};

      await client
        .post(routes.requestVerification)
        .auth(userToken, {type: 'bearer'})
        .field('userData', JSON.stringify(invalidUserData))
        .attach('backDocument', fakeFilePath)
        .attach('frontDocument', fakeFilePath)
        .attach('selfie', fakeFilePath)
        .expect(422);
    });
  });

  describe(`Route PATCH ${routes.userVerify}`, () => {
    it('Should trow 401 without token', async () => {
      await client
        .patch(routes.userVerify + userToVerifyId)
        .expect(401);
    });

    it('Should trow 403 for normal user token', async () => {
      await client
        .patch(routes.userVerify + userToVerifyId)
        .auth(userToken, {type: 'bearer'})
        .send({accepted: false, comment: 'Invalid Document number'})
        .expect(403);
    });

    it('Should trow 404 with non-existent id', async () => {
      await client
        .patch(routes.userVerify + noExistingUserId)
        .auth(superToken, {type: 'bearer'})
        .send({accepted: false, comment: 'Invalid Document number'})
        .expect(404);
    });

    it('Should trow 400 with invalid format id', async () => {
      await client
        .patch(routes.userVerify + 'invalid-format-id')
        .auth(superToken, {type: 'bearer'})
        .send({accepted: false, comment: 'Invalid Document number'})
        .expect(400);
    });

    it('Should trow 404 for user without identity requests', async () => {
      await client
        .patch(routes.userVerify + userWithoutRequestsId)
        .auth(superToken, {type: 'bearer'})
        .send({accepted: false, comment: 'Invalid Document number'})
        .expect(404);
    });

    it('Should trow 404 for user without pending request', async () => {
      await client
        .patch(routes.userVerify + rejectedUserId)
        .auth(superToken, {type: 'bearer'})
        .send({accepted: false, comment: 'Invalid Document number'})
        .expect(404);
    });

    it('Should trow 400 for request without body', async () => {
      await client
        .patch(routes.userVerify + rejectedUserId)
        .auth(superToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should trow 422 without accept property', async () => {
      await client
        .patch(routes.userVerify + rejectedUserId)
        .auth(superToken, {type: 'bearer'})
        .send({comment: 'Invalid Document number'})
        .expect(422);
    });

    it('Should trow 422 for no boolean accept', async () => {
      await client
        .patch(routes.userVerify + rejectedUserId)
        .auth(superToken, {type: 'bearer'})
        .send({accepted: 'shae', comment: 'Invalid Document number'})
        .expect(422);
    });

    it('Should trow 422 for more 255 characters comment', async () => {
      await client
        .patch(routes.userVerify + rejectedUserId)
        .auth(superToken, {type: 'bearer'})
        .send({accepted: false, comment: 'I'.repeat(256)})
        .expect(422);
    });

    it('Should save verification successfully', async () => {
      await client
        .patch(routes.userVerify + userToVerifyId)
        .auth(superToken, {type: 'bearer'})
        .send({accepted: false, comment: 'Invalid Document number'})
        .expect(204);
    });
  });

  describe(`Route PATCH ${routes.updateRole}`, () => {
    it('Should throw 401 without token', async () => {
      await client
        .patch(routes.updateRole + userTochangeRole)
        .send({role: UserRole.ADM})
        .expect(401);
    });

    it('Should throw 403 for normal user', async () => {
      await client
        .patch(routes.updateRole + userTochangeRole)
        .send({role: UserRole.ADM})
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 403 for admin user', async () => {
      await client
        .patch(routes.updateRole + userTochangeRole)
        .send({role: UserRole.ADM})
        .auth(adminToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 400 for request without body', async () => {
      await client
        .patch(routes.updateRole + userTochangeRole)
        .auth(superToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 422 for empty body', async () => {
      await client
        .patch(routes.updateRole + userTochangeRole)
        .send({})
        .auth(superToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for no existing role', async () => {
      await client
        .patch(routes.updateRole + userTochangeRole)
        .send({role: 'DRIVER'})
        .auth(superToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should not update user role to SUPER', async () => {
      await client
        .patch(routes.updateRole + userTochangeRole)
        .send({role: UserRole.SUPER})
        .auth(superToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should successfully update user role', async () => {
      await client
        .patch(routes.updateRole + userTochangeRole)
        .send({role: UserRole.ADM})
        .auth(superToken, {type: 'bearer'})
        .expect(204);
    });

  })
});
