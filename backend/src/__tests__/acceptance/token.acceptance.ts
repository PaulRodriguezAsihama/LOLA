/* eslint-disable @typescript-eslint/no-unused-vars */
import {Client, expect, sinon} from '@loopback/testlab';
import {CattleTokenApplication} from '../../application';
import {FileStorage} from '../../models';
import {LocalStorageService} from '../../services/local-storage.service';
import {createLoginTestUsers, login, loginAsUser} from '../helpers/auth.helpers';
import {loadEmptyProjectsFromJson, unloadEmptyProjectsFromJson, userWithoutProjects, userWithProjects} from '../helpers/project.helpers';
import {tokenRepository} from '../helpers/repository.helpers';
import {setupApplication} from '../helpers/test-helper';
import {tokenId} from '../helpers/token.helpers';
import {loadFileStoragesFromJson, unloadFileStoragesFromJson} from '../helpers/user-verification.helper';
import {loadUsersFromJson, unloadUsersFromJson} from '../helpers/user.helper';

describe('Tokens (acceptance)', () => {
  let app: CattleTokenApplication;
  let client: Client;
  let deleteTestUsers: () => Promise<void>;
  let userToken: string;
  let userWithProjectsToken: string;

  let localStorageServiceMock: sinon.SinonStubbedInstance<LocalStorageService>;

  const routes = {
    tokens: '/tokens/'
  };

  before(async () => {
    ({app, client} = await setupApplication());
    deleteTestUsers = await createLoginTestUsers();
    userToken = await loginAsUser(client);

    localStorageServiceMock = sinon.createStubInstance(LocalStorageService);
    localStorageServiceMock.uploadAndRegisterFile.resolves([
      {id: '0be3f0fd-df8c-46bc-a5ad-2288a02a93e4'} as FileStorage
    ])
    localStorageServiceMock.deleteFiles.resolves();

    app.bind('services.LocalStorageService').to(localStorageServiceMock);

    await loadFileStoragesFromJson();
    await loadUsersFromJson();
    await loadEmptyProjectsFromJson();

    userWithProjectsToken = await login(client, userWithProjects);
  });
  after(async () => {
    await deleteTestUsers();
    await unloadEmptyProjectsFromJson();
    await unloadUsersFromJson();
    await unloadFileStoragesFromJson();
    await app.stop();
  });

  describe(`Route PATCH ${routes.tokens}{id}`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({name: 'Naughty Dogs'})
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({name: 'Naughty Dogs'})
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned campaigns found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .patch(routes.tokens + tokenId)
        .send({name: 'Naughty Dogs'})
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid token id', async () => {
      await client
        .patch(routes.tokens + 'invalid-campaign-id')
        .send({name: 'Naughty Dogs'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing token id', async () => {
      await client
        .patch(routes.tokens + 'aff5ec4a-644d-4825-3333-622f4f120eed')
        .send({name: 'Naughty Dogs'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should return 400 without body', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 400 for empty body', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should update the name', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({name: 'New token'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const token = await tokenRepository.findById(tokenId);
      expect(token.name).to.equal('New token');
    });

    it('Should throw 422 for name with more 64 characters', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({name: 'N'.repeat(65)})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the ticker', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({ticker: 'NTY'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const token = await tokenRepository.findById(tokenId);
      expect(token.ticker).to.equal('NTY');
    });

    it('Should throw 422 for ticker with more 64 characters', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({ticker: 'N'.repeat(65)})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the supply', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({supply: 200000})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const token = await tokenRepository.findById(tokenId);
      expect(token.supply).to.equal(200000);
    });

    it('Should throw 422 for supply lower than 100', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({supply: 99})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for supply higher than 100M', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({supply: 100000001})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for supply with more than 2 decimals', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({supply: 200.011})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the price', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({price: 20.2})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const token = await tokenRepository.findById(tokenId);
      expect(token.price).to.equal(20.2);
    });

    it('Should update to initial PTSM price', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({price: 0.000333})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const token = await tokenRepository.findById(tokenId);
      expect(token.price).to.equal(0.000333);
    });

    it('Should throw 422 for price higher than 10000', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({price: 10001})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the decimalAmount', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({decimalAmount: 6})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const token = await tokenRepository.findById(tokenId);
      expect(token.decimalAmount).to.equal(6);
    });

    it('Should throw 422 for decimalAmount lower than zero', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({decimalAmount: -1})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the burnable', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({burnable: true})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const token = await tokenRepository.findById(tokenId);
      expect(token.burnable).to.be.true();
    });

    it('Should throw 422 for non boolean burnable', async () => {
      await client
        .patch(routes.tokens + tokenId)
        .send({burnable: -1})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });
  });
});
