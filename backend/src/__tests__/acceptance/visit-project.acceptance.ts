import {Client, expect, sinon} from '@loopback/testlab';
import {CattleTokenApplication} from '../../application';
import {CampaignInvestorModel} from '../../controllers/schemas/visit-project.schema';
import {ProjectState} from '../../enums';
import {createLoginTestUsers, login, loginAsUser} from '../helpers/auth.helpers';
import {loadEmptyProjectsFromJson, unloadEmptyProjectsFromJson, userWithFullProjects, userWithoutProjects} from '../helpers/project.helpers';
import {campaignRepository, projectRepository} from '../helpers/repository.helpers';
import {setupApplication} from '../helpers/test-helper';
import {loadFileStoragesFromJson, unloadFileStoragesFromJson} from '../helpers/user-verification.helper';
import {loadUsersFromJson, unloadUsersFromJson} from '../helpers/user.helper';
import {fullCampaignId, getInvestors, loadVisitsFromJson, loadWalletsFromJson, relatedProjectId, unloadVisitFromJson, unloadWalletsFromJson} from '../helpers/visit-project.helpers';

describe('Projects stats (acceptance)', () => {
  let app: CattleTokenApplication;
  let client: Client;
  let deleteTestUsers: () => Promise<void>;
  let userToken: string;
  let userWithFullProjectsToken: string;

  const routes = {
    stats: '/campaigns/stats/',
    investors: '/campaigns/investors/'
  };

  before(async () => {
    ({app, client} = await setupApplication());
    deleteTestUsers = await createLoginTestUsers();
    userToken = await loginAsUser(client);

    await loadFileStoragesFromJson();
    await loadUsersFromJson();
    await loadEmptyProjectsFromJson();

    userWithFullProjectsToken = await login(client, userWithFullProjects);
  });
  after(async () => {
    await deleteTestUsers();
    await unloadEmptyProjectsFromJson();
    await unloadFileStoragesFromJson();
    await unloadUsersFromJson();
    await app.stop();
  });

  describe(`Route GET ${routes.stats}{id}`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .get(routes.stats + fullCampaignId)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .get(routes.stats + fullCampaignId)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned campaigns found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .get(routes.stats + fullCampaignId)
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid campaign id', async () => {
      await client
        .get(routes.stats + 'invalid-campaign-id')
        .auth(userWithFullProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing campaign id', async () => {
      await client
        .get(routes.stats + 'afb5ec4a-644d-4825-3333-622f4f120eed')
        .auth(userWithFullProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 409 for no active project', async () => {
      await client
        .get(routes.stats + fullCampaignId)
        .auth(userWithFullProjectsToken, {type: 'bearer'})
        .expect(409);
    });

    describe('Testing for active project', () => {
      before(async () => {
        await projectRepository.updateById(relatedProjectId, {state: ProjectState.ACTIVE});
        await campaignRepository.updateById(fullCampaignId, {contractAddress: 'AnyContractAddress'});
      });
      after(async () => {
        await projectRepository.updateById(relatedProjectId, {state: ProjectState.DRAFT});
        await campaignRepository.updateById(fullCampaignId, {contractAddress: undefined});
        await unloadVisitFromJson();
      });

      it('Should successfully get data for empty visits', async () => {
        await client
          .get(routes.stats + fullCampaignId)
          .query({startDate: '2024-01-01', endDate: '2025-01-01'})
          .auth(userWithFullProjectsToken, {type: 'bearer'})
          .expect(200)
          .expect(resp => {
            expect(resp.body).not.be.null();
            expect(resp.body.totalVisits).to.equal(0);
            expect(resp.body.visitsByDay).to.be.empty();
          });
      });

      it('Should successfully get data with visits', async () => {
        await loadVisitsFromJson();
        await client
          .get(routes.stats + fullCampaignId)
          .query({startDate: '2024-01-01', endDate: '2025-01-01'})
          .auth(userWithFullProjectsToken, {type: 'bearer'})
          .expect(200)
          .expect(resp => {
            expect(resp.body).not.be.null();
            expect(resp.body.totalVisits).to.equal(20);
            expect(resp.body.visitsByDay.length).to.greaterThan(0);
            expect(typeof resp.body.minFundraisingGoal).to.equal('number');
            expect(typeof resp.body.fundraisingGoal).to.equal('number');
            expect(typeof resp.body.totalAmountRaised).to.equal('string');
            expect(resp.body.investorsCount).to.equal(0);
          });
      });
    });
  });

  describe(`Route GET ${routes.investors}{id}`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .get(routes.investors + fullCampaignId)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .get(routes.investors + fullCampaignId)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned campaigns found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .get(routes.investors + fullCampaignId)
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid campaign id', async () => {
      await client
        .get(routes.investors + 'invalid-campaign-id')
        .auth(userWithFullProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing campaign id', async () => {
      await client
        .get(routes.investors + 'afb5ec4a-644d-4825-3333-622f4f120eed')
        .auth(userWithFullProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 409 for no active project', async () => {
      await client
        .get(routes.investors + fullCampaignId)
        .auth(userWithFullProjectsToken, {type: 'bearer'})
        .expect(409);
    });

    describe('Testing for active project', () => {
      before(async () => {
        await projectRepository.updateById(relatedProjectId, {state: ProjectState.ACTIVE});
        await campaignRepository.updateById(fullCampaignId, {contractAddress: 'AnyContractAddress'});
      });
      after(async () => {
        await projectRepository.updateById(relatedProjectId, {state: ProjectState.DRAFT});
        await campaignRepository.updateById(fullCampaignId, {contractAddress: undefined});
        await unloadWalletsFromJson();
      });

      it('Should get empty array without investors', async () => {
        await client
          .get(routes.investors + fullCampaignId)
          .auth(userWithFullProjectsToken, {type: 'bearer'})
          .expect(200)
          .expect(resp => {
            expect(resp.body).not.be.null();
            expect(resp.body.data.length).to.equal(0);
            expect(resp.body.count).to.equal(0);
          });
      });

      it('Should get all invesments including users with more than one wallet', async () => {
        await loadWalletsFromJson();
        const investors = getInvestors();

        await client
          .get(routes.investors + fullCampaignId)
          .auth(userWithFullProjectsToken, {type: 'bearer'})
          .expect(200)
          .expect(resp => {
            expect(resp.body).not.be.null();
            expect(resp.body.data.length).to.equal(investors.length);
            expect(resp.body.count).to.equal(investors.length);
            const investorsData: CampaignInvestorModel[] = resp.body.data;

            for (const investorData of investorsData) {
              expect(investorData.name).not.be.null();
              expect(investorData.lastName).not.be.null();
              expect(investorData.email).not.be.null();
              expect(investorData.investAmount).to.be.String();
            }
          });
      });
    });
  });
});
