import {Client, expect} from '@loopback/testlab';
import {CattleTokenApplication} from '../../application';
import {createLoginTestUsers, loginAsUser} from '../helpers/auth.helpers';
import {setupApplication} from '../helpers/test-helper';
import {loadFileStoragesFromJson, unloadFileStoragesFromJson} from '../helpers/user-verification.helper';
import {loadUsersFromJson, unloadUsersFromJson} from '../helpers/user.helper';
import {deleteWalletsById} from '../helpers/visit-project.helpers';

describe('Wallets (acceptance)', () => {
  let app: CattleTokenApplication;
  let client: Client;
  let deleteTestUsers: () => Promise<void>;
  let userToken: string;
  const registeredWalletIds: string[] = [];

  const routes = {
    wallets: '/wallets/',
    registered: '/wallets/registered/'
  };

  before(async () => {
    ({app, client} = await setupApplication());
    deleteTestUsers = await createLoginTestUsers();
    userToken = await loginAsUser(client);

    await loadFileStoragesFromJson();
    await loadUsersFromJson();
  });
  after(async () => {
    await deleteWalletsById(registeredWalletIds);

    await deleteTestUsers();
    await unloadUsersFromJson();
    await unloadFileStoragesFromJson();
    await app.stop();
  });

  describe(`Route POST ${routes.wallets}`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .post(routes.wallets)
        .send({address: '9uVjLVtYXhpT9EX5x3MfwgPZGWJB1STzLxAMDu7uFtM7'})
        .expect(401);
    });

    it('Should throw 400 without body', async () => {
      await client
        .post(routes.wallets)
        .auth(userToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 422 for empty body', async () => {
      await client
        .post(routes.wallets)
        .send({})
        .auth(userToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for body with additional properties', async () => {
      await client
        .post(routes.wallets)
        .send({address: '9uVjLVtYXhpT9EX5x3MfwgPZGWJB1STzLxAMDu7uFtM7', id: '69d1657e-604e-4064-b03c-cf9227b4326c'})
        .auth(userToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for empty address', async () => {
      await client
        .post(routes.wallets)
        .send({address: ''})
        .auth(userToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should sucessfully create a new wallet for user', async () => {
      await client
        .post(routes.wallets)
        .send({address: '9uVjLVtYXhpT9EX5x3MfwgPZGWJB1STzLxAMDu7uFtM7'})
        .auth(userToken, {type: 'bearer'})
        .expect(200)
        .expect(resp => {
          expect(resp.body).not.be.null();
          expect(resp.body.address).to.equal('9uVjLVtYXhpT9EX5x3MfwgPZGWJB1STzLxAMDu7uFtM7');
          registeredWalletIds.push(resp.body.id);
        });
    });

    it('Should throw 400 for existing wallet address', async () => {
      await client
        .post(routes.wallets)
        .send({address: '9uVjLVtYXhpT9EX5x3MfwgPZGWJB1STzLxAMDu7uFtM7'})
        .auth(userToken, {type: 'bearer'})
        .expect(400);
    });
  });

  describe(`Route POST ${routes.registered}`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .get(routes.registered)
        .expect(401);
    });

    it('Should return previously saved wallet', async () => {
      await client
        .get(routes.registered)
        .auth(userToken, {type: 'bearer'})
        .expect(200)
        .expect(resp => {
          expect(resp.body).not.be.null();
          expect(resp.body.length).to.equal(1);
          expect(resp.body[0].id).to.equal(registeredWalletIds[0]);
        });
    });
  });
});
