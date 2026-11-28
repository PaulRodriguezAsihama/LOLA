import {Client, expect} from '@loopback/testlab';
import {CattleTokenApplication} from '../../application';
import {createLoginTestUsers, loginAsAdmin, loginAsSuper, loginAsUser} from '../helpers/auth.helpers';
import {irIdToUpdate} from '../helpers/identity-request.helper';
import {identityRequestRepository} from '../helpers/repository.helpers';
import {setupApplication} from '../helpers/test-helper';
import {loadFileStoragesFromJson, loadVerificationsFromJson, unloadFileStoragesFromJson, unloadVerificationsFromJson} from '../helpers/user-verification.helper';
import {loadUsersFromJson, unloadUsersFromJson} from '../helpers/user.helper';

describe('User Verification (acceptance)', () => {
  let app: CattleTokenApplication;
  let client: Client;
  let deleteTestUsers: () => Promise<void>;
  let superToken: string;
  let adminToken: string;
  let userToken: string;

  const routes = {
    identityRequests: '/identity-requests/',
  };

  before(async () => {
    ({app, client} = await setupApplication());
    deleteTestUsers = await createLoginTestUsers();
    superToken = await loginAsSuper(client);
    adminToken = await loginAsAdmin(client);
    userToken = await loginAsUser(client);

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

  describe(`Route PATCH ${routes.identityRequests}{id}`, () => {
    it('Should trow 401 for unauthorized requests', async () => {
      await client
        .patch(routes.identityRequests + irIdToUpdate)
        .send({state: 'rejected'})
        .expect(401);
    });

    it('Should trow 403 for normal users', async () => {
      await client
        .patch(routes.identityRequests + irIdToUpdate)
        .auth(userToken, {type: 'bearer'})
        .send({state: 'rejected'})
        .expect(403);
    });

    it('Should trow 403 for admin users', async () => {
      await client
        .patch(routes.identityRequests + irIdToUpdate)
        .auth(adminToken, {type: 'bearer'})
        .send({state: 'rejected'})
        .expect(403);
    });

    it('Should trow 400 for invalid id format', async () => {
      await client
        .patch(routes.identityRequests + 'invalid-id-format')
        .auth(superToken, {type: 'bearer'})
        .send({state: 'rejected'})
        .expect(400);
    });

    it('Should trow 404 for no existing id', async () => {
      await client
        .patch(routes.identityRequests + '9d42222e-3154-4802-830e-572912afdd35')
        .auth(superToken, {type: 'bearer'})
        .send({state: 'rejected'})
        .expect(404);
    });

    it('Should trow 422 for invalid state', async () => {
      await client
        .patch(routes.identityRequests + irIdToUpdate)
        .auth(superToken, {type: 'bearer'})
        .send({state: 'fixed'})
        .expect(422);
    });

    it('Should sucessfully update the state state', async () => {
      await client
        .patch(routes.identityRequests + irIdToUpdate)
        .auth(superToken, {type: 'bearer'})
        .send({state: 'accepted'})
        .expect(204);

      let identity = await identityRequestRepository.findById(irIdToUpdate);
      expect(identity.state).to.equal('accepted');

      await client
        .patch(routes.identityRequests + irIdToUpdate)
        .auth(superToken, {type: 'bearer'})
        .send({state: 'pending'})
        .expect(204);

      identity = await identityRequestRepository.findById(irIdToUpdate);
      expect(identity.state).to.equal('pending');
    });
  });
});
