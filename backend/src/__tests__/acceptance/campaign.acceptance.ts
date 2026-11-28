/* eslint-disable @typescript-eslint/no-unused-vars */
import {Client, expect, sinon} from '@loopback/testlab';
import moment from 'moment';
import {CattleTokenApplication} from '../../application';
import {CampaignState, PaymentPeriod, ProjectState} from '../../enums';
import {FileStorage} from '../../models';
import {LocalStorageService} from '../../services/local-storage.service';
import {createLoginTestUsers, login, loginAsUser} from '../helpers/auth.helpers';
import {campaignId, newMilestone, newPayment, newPeriodicPayment, notifyNewId, relatedProjectId} from '../helpers/campaign.helpers';
import {loadNewsFromJson, unloadNewsFromJson} from '../helpers/new.helpers';
import {fakeTokenAddress, loadEmptyProjectsFromJson, unloadEmptyProjectsFromJson, userWithoutProjects, userWithProjects} from '../helpers/project.helpers';
import {campaignRepository, milestoneRepository, paymentRepository, projectRepository} from '../helpers/repository.helpers';
import {setupApplication} from '../helpers/test-helper';
import {loadFileStoragesFromJson, unloadFileStoragesFromJson} from '../helpers/user-verification.helper';
import {loadUsersFromJson, unloadUsersFromJson} from '../helpers/user.helper';

describe('Campaigns (acceptance)', () => {
  let app: CattleTokenApplication;
  let client: Client;
  let deleteTestUsers: () => Promise<void>;
  let userToken: string;
  let userWithProjectsToken: string;
  let previuosMilestoneCreatedId: string | undefined;
  let previuosPaymentCreatedId: string | undefined;

  let localStorageServiceMock: sinon.SinonStubbedInstance<LocalStorageService>;

  const routes = {
    campaigns: '/campaigns/',
    milestones: '/milestones/',
    payments: '/payments/',
    cancelCampaign: '/campaigns/cancel/'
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
    await loadNewsFromJson();

    userWithProjectsToken = await login(client, userWithProjects);
  });
  after(async () => {
    await deleteTestUsers();
    await unloadNewsFromJson();
    await unloadEmptyProjectsFromJson();
    await unloadUsersFromJson();
    await unloadFileStoragesFromJson();
    await app.stop();
  });

  describe(`Route PATCH ${routes.campaigns}{id}`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({name: 'Naughty Dogs'})
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({name: 'Naughty Dogs'})
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned campaigns found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .patch(routes.campaigns + campaignId)
        .send({name: 'Naughty Dogs'})
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid campaign id', async () => {
      await client
        .patch(routes.campaigns + 'invalid-campaign-id')
        .send({name: 'Naughty Dogs'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing campaign id', async () => {
      await client
        .patch(routes.campaigns + 'afb5ec4a-644d-4825-3333-622f4f120eed')
        .send({name: 'Naughty Dogs'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should return 400 without body', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should trow 400 for empty body', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should update the name', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({name: 'New campaign'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId);
      expect(campaign.name).to.equal('New campaign');
    });

    it('Should throw 422 for name with more 64 characters', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({name: 'N'.repeat(65)})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the description', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({description: 'New campaign'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId);
      expect(campaign.description).to.equal('New campaign');
    });

    it('Should throw 422 for description with more 255 characters', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({description: 'N'.repeat(256)})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the tokenSupply', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({tokenSupply: 200000.1})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId);
      expect(campaign.tokenSupply).to.equal(200000.1);
    });

    it('Should throw 422 for tokenSupply lower than zero', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({tokenSupply: -1})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the tokenUnexpectedVariation', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({tokenUnexpectedVariation: 2000})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId);
      expect(campaign.tokenUnexpectedVariation).to.equal(2000);
    });

    it('Should update the paymentDateRange', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({paymentDateRange: 20})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId);
      expect(campaign.paymentDateRange).to.equal(20);
    });

    it('Should throw 422 for paymentDateRange lower than zero', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({paymentDateRange: -1})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for paymentDateRange higher than 100', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({paymentDateRange: 101})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the delayMaxTimes', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({delayMaxTimes: 2})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId);
      expect(campaign.delayMaxTimes).to.equal(2);
    });

    it('Should throw 422 for delayMaxTimes lower than zero', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({delayMaxTimes: -1})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for delayMaxTimes higher than 5', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({delayMaxTimes: 6})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the fundraisingGoal', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({fundraisingGoal: 50000.01})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId);
      expect(campaign.fundraisingGoal).to.equal(50000.01);
    });

    it('Should throw 422 for fundraisingGoal lower than 1000', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({fundraisingGoal: 999})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for fundraisingGoal higher than 100M', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({fundraisingGoal: 100000001})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for fundraisingGoal with more than 2 decimals', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({fundraisingGoal: 2000.001})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the minFundraisingGoal', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({minFundraisingGoal: 0.01})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId);
      expect(campaign.minFundraisingGoal).to.equal(0.01);
    });

    it('Should throw 422 for minFundraisingGoal lower than 0.01', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({minFundraisingGoal: 0.009})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for minFundraisingGoal higher than 100M', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({minFundraisingGoal: 100000001})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for minFundraisingGoal with more than 2 decimals', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({minFundraisingGoal: 1000.001})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the warranty', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({warranty: 0.001})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId);
      expect(campaign.warranty).to.equal(0.001);
    });

    it('Should throw 422 for warranty lower than 0.001', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({warranty: 0.0009})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for warranty higher than 100', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({warranty: 101})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for warranty with more than 3 decimals', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({warranty: 10.0001})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the startDate', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({startDate: '2024-12-11'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId);
      expect(campaign.startDate?.toISOString()).to.startWith('2024-12-11T00:00');
    });

    it('Should throw 422 for bad format startDate', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({startDate: '74837.435'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for startDate after 2 years', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({startDate: moment().add(2, 'years').add(1, 'day').format('YYYY-MM-DD')})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the endDate', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({endDate: '2024-12-11'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId);
      expect(campaign.endDate?.toISOString()).to.startWith('2024-12-11T23:59:59');
    });

    it('Should throw 422 for bad format endDate', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({endDate: '74837.435'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });
  });

  describe(`Route PATCH ${routes.campaigns}{id} with published project`, () => {
    before(async () => {
      await projectRepository.updateById(relatedProjectId, {
        state: ProjectState.ACTIVE,
      });
      await campaignRepository.updateById(campaignId, {
        contractAddress: fakeTokenAddress
      });
    });
    after(async () => {
      await projectRepository.updateById(relatedProjectId, {
        state: ProjectState.DRAFT,
      });
      await campaignRepository.updateById(campaignId, {
        contractAddress: undefined
      });
    });

    it('Should throw 409 without new id', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({startDate: '2025-12-11', endDate: '2026-12-11'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(409);
    });

    it('Should throw 422 with invalid new id', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({startDate: '2025-12-11', endDate: '2026-12-11', notifyNewId: 'invalid-id'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 404 with no existing new id', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({startDate: '2025-12-11', endDate: '2026-12-11', notifyNewId: 'f3081a06-5797-498b-b21b-6bccd804aab1'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should update the startDate and endDate before campaign ICO begins', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({startDate: '2025-12-11', endDate: '2026-12-11', notifyNewId})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId);
      expect(campaign.startDate?.toISOString()).to.startWith('2025-12-11T00:00');
      expect(campaign.endDate?.toISOString()).to.startWith('2026-12-11T23:59:59');
    });

    it('Should throw 409 without endDate with active campaign', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({startDate: '2025-12-11', notifyNewId})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(409);
    });

    it('Should update the endDate after campaign ICO begins', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({endDate: '2027-12-11', notifyNewId})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId);
      expect(campaign.endDate?.toISOString()).to.startWith('2027-12-11T23:59:59');
    });

    it('Should update the endDate with min amount reached', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({endDate: '2028-12-11', notifyNewId})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId);
      expect(campaign.endDate?.toISOString()).to.startWith('2028-12-11T23:59:59');
    });

    it('Should throw 409 for ended success campaign', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({startDate: '2025-12-11', endDate: '2026-12-11', notifyNewId})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(409);
    });

    it('Should throw 409 for ended failed campaign', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({startDate: '2025-12-11', endDate: '2026-12-11', notifyNewId})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(409);
    });

    it('Should throw 409 for canceled campaign', async () => {
      await client
        .patch(routes.campaigns + campaignId)
        .send({startDate: '2025-12-11', endDate: '2026-12-11', notifyNewId})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(409);
    });
  });

  describe(`Route POST ${routes.campaigns}{id}/milestone`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .post(routes.campaigns + campaignId + '/milestone')
        .send(newMilestone)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .post(routes.campaigns + campaignId + '/milestone')
        .send(newMilestone)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned campaigns found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .post(routes.campaigns + campaignId + '/milestone')
        .send(newMilestone)
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid campaign id', async () => {
      await client
        .post(routes.campaigns + 'invalid-campaign-id/milestone')
        .send(newMilestone)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing campaign id', async () => {
      await client
        .post(routes.campaigns + 'afb5ec4a-644d-4825-3333-622f4f120eed/milestone')
        .send(newMilestone)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should return 400 without body', async () => {
      await client
        .post(routes.campaigns + campaignId + '/milestone')
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 422 without targetDate', async () => {
      const {targetDate, ...invalidData} = newMilestone;

      await client
        .post(routes.campaigns + campaignId + '/milestone')
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 without description', async () => {
      const {description, ...invalidData} = newMilestone;

      await client
        .post(routes.campaigns + campaignId + '/milestone')
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 with invalid format date', async () => {
      const invalidData = {...newMilestone, targetDate: '343.34'};

      await client
        .post(routes.campaigns + campaignId + '/milestone')
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for description with more 64 characters', async () => {
      const invalidData = {...newMilestone, description: 's'.repeat(65)};

      await client
        .post(routes.campaigns + campaignId + '/milestone')
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should create a new Milestone', async () => {
      await client
        .post(routes.campaigns + campaignId + '/milestone')
        .send(newMilestone)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(200);

      const campaign = await campaignRepository.findById(campaignId, {
        include: ['milestones']
      });
      expect(campaign.milestones).to.have.length(1);
      expect(campaign.milestones?.at(0)?.description).to.equal(newMilestone.description);
      previuosMilestoneCreatedId = campaign.milestones?.at(0)?.id;
    });
  });

  describe(`Route POST ${routes.campaigns}{id}/payment`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .post(routes.campaigns + campaignId + '/payment')
        .send(newPayment)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .post(routes.campaigns + campaignId + '/payment')
        .send(newPayment)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned campaigns found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .post(routes.campaigns + campaignId + '/payment')
        .send(newPayment)
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid campaign id', async () => {
      await client
        .post(routes.campaigns + 'invalid-campaign-id/payment')
        .send(newPayment)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing campaign id', async () => {
      await client
        .post(routes.campaigns + 'afb5ec4a-644d-4825-3333-622f4f120eed/payment')
        .send(newPayment)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should return 400 without body', async () => {
      await client
        .post(routes.campaigns + campaignId + '/payment')
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 422 without paymentDate', async () => {
      const {paymentDate, ...invalidData} = newPayment;

      await client
        .post(routes.campaigns + campaignId + '/payment')
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 without ratio', async () => {
      const {ratio, ...invalidData} = newPayment;

      await client
        .post(routes.campaigns + campaignId + '/payment')
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 without profitability', async () => {
      const {profitability, ...invalidData} = newPayment;

      await client
        .post(routes.campaigns + campaignId + '/payment')
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for paymentNo lower than 1', async () => {
      const invalidData = {...newPayment, paymentNo: 0};

      await client
        .post(routes.campaigns + campaignId + '/payment')
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for invalid format paymentDate', async () => {
      const invalidData = {...newPayment, paymentDate: 'asdf3324'};

      await client
        .post(routes.campaigns + campaignId + '/payment')
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for ratio lower than 1', async () => {
      const invalidData = {...newPayment, ratio: 0.9};

      await client
        .post(routes.campaigns + campaignId + '/payment')
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for ratio greater than 100', async () => {
      const invalidData = {...newPayment, ratio: 101};

      await client
        .post(routes.campaigns + campaignId + '/payment')
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for profitability lower than 0.001', async () => {
      const invalidData = {...newPayment, profitability: 0.0009};

      await client
        .post(routes.campaigns + campaignId + '/payment')
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for profitability greater than 100', async () => {
      const invalidData = {...newPayment, profitability: 101};

      await client
        .post(routes.campaigns + campaignId + '/payment')
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should register a new payment', async () => {
      await client
        .post(routes.campaigns + campaignId + '/payment')
        .send(newPayment)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(200)
        .expect(resp => {
          expect(resp.body).not.null();
          expect(resp.body.profitability).to.equal(newPayment.profitability);
        });
      const campaign = await campaignRepository.findById(campaignId, {
        include: ['payments']
      });
      expect(campaign.payments).to.have.length(1);
      previuosPaymentCreatedId = campaign.payments?.at(0)?.id;
    });
  });

  describe(`Route PATCH ${routes.campaigns}{id}/periodic-payment`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .patch(routes.campaigns + campaignId + '/periodic-payment')
        .send(newPeriodicPayment)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .patch(routes.campaigns + campaignId + '/periodic-payment')
        .send(newPeriodicPayment)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned campaigns found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .patch(routes.campaigns + campaignId + '/periodic-payment')
        .send(newPeriodicPayment)
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid campaign id', async () => {
      await client
        .patch(routes.campaigns + 'invalid-campaign-id/periodic-payment')
        .send(newPeriodicPayment)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing campaign id', async () => {
      await client
        .patch(routes.campaigns + 'afb5ec4a-644d-4825-3333-622f4f120eed/periodic-payment')
        .send(newPeriodicPayment)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should return 400 without body', async () => {
      await client
        .patch(routes.campaigns + campaignId + '/periodic-payment')
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should update the startPaymentDate', async () => {
      await client
        .patch(routes.campaigns + campaignId + '/periodic-payment')
        .send({startPaymentDate: '2024-12-12'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId, {
        include: ['periodicPayments']
      });
      expect(campaign.periodicPayments?.at(0)?.startPaymentDate?.toISOString()).to.startWith('2024-12-12');
    });

    it('Should throw 422 for invalid format startPaymentDate', async () => {
      await client
        .patch(routes.campaigns + campaignId + '/periodic-payment')
        .send({startPaymentDate: '2024.4dsd'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the periodNum', async () => {
      await client
        .patch(routes.campaigns + campaignId + '/periodic-payment')
        .send({periodNum: 2})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId, {
        include: ['periodicPayments']
      });
      expect(campaign.periodicPayments?.at(0)?.periodNum).to.equal(2);
    });

    it('Should throw 422 for periodNum lower than 1', async () => {
      await client
        .patch(routes.campaigns + campaignId + '/periodic-payment')
        .send({periodNum: 0})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the period', async () => {
      await client
        .patch(routes.campaigns + campaignId + '/periodic-payment')
        .send({period: PaymentPeriod.MONTH})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId, {
        include: ['periodicPayments']
      });
      expect(campaign.periodicPayments?.at(0)?.period).to.equal(PaymentPeriod.MONTH);
    });

    it('Should throw 422 for no existing period', async () => {
      await client
        .patch(routes.campaigns + campaignId + '/periodic-payment')
        .send({period: 'DAILY'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the profitability', async () => {
      await client
        .patch(routes.campaigns + campaignId + '/periodic-payment')
        .send({profitability: 0.001})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId, {
        include: ['periodicPayments']
      });
      expect(campaign.periodicPayments).to.have.length(1);
      expect(campaign.periodicPayments?.at(0)?.profitability).to.equal(0.001);
    });

    it('Should throw 422 for profitability lower than 0.001', async () => {
      await client
        .patch(routes.campaigns + campaignId + '/periodic-payment')
        .send({profitability: 0.0009})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for profitability greater than 100', async () => {
      await client
        .patch(routes.campaigns + campaignId + '/periodic-payment')
        .send({profitability: 101})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });
  });

  describe(`Route PATCH ${routes.milestones}{id}`, () => {
    before(() => {
      if (!previuosMilestoneCreatedId) {
        throw new Error('Milestone not created');
      }
    })

    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .patch(routes.milestones + previuosMilestoneCreatedId)
        .send(newMilestone)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .patch(routes.milestones + previuosMilestoneCreatedId)
        .send(newMilestone)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned milestones found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .patch(routes.milestones + previuosMilestoneCreatedId)
        .send(newMilestone)
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid milestone id', async () => {
      await client
        .patch(routes.milestones + 'invalid-campaign-id')
        .send(newMilestone)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing milestone id', async () => {
      await client
        .patch(routes.milestones + 'afb5ec4a-644d-4825-3333-622f4f120eed')
        .send(newMilestone)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should return 400 without body', async () => {
      await client
        .patch(routes.milestones + previuosMilestoneCreatedId)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should update targetDate', async () => {
      await client
        .patch(routes.milestones + previuosMilestoneCreatedId)
        .send({targetDate: '2024-12-12'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);
    });

    it('Should update description', async () => {
      await client
        .patch(routes.milestones + previuosMilestoneCreatedId)
        .send({description: 'new description'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);
    });

    it('Should throw 422 with invalid format date', async () => {
      await client
        .patch(routes.milestones + previuosMilestoneCreatedId)
        .send({targetDate: '343.34'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for description with more 64 characters', async () => {
      await client
        .patch(routes.milestones + previuosMilestoneCreatedId)
        .send({description: 's'.repeat(65)})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });
  });

  describe(`Route DELETE ${routes.milestones}{id}`, () => {
    before(() => {
      if (!previuosMilestoneCreatedId) {
        throw new Error('Milestone not created');
      }
    })

    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .del(routes.milestones + previuosMilestoneCreatedId)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .del(routes.milestones + previuosMilestoneCreatedId)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned milestones found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .del(routes.milestones + previuosMilestoneCreatedId)
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid milestone id', async () => {
      await client
        .del(routes.milestones + 'invalid-campaign-id')
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing milestone id', async () => {
      await client
        .del(routes.milestones + 'afb5ec4a-644d-4825-3333-622f4f120eed')
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should delete the milestone', async () => {
      await client
        .del(routes.milestones + previuosMilestoneCreatedId)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const exists = await milestoneRepository.exists(previuosMilestoneCreatedId!);
      expect(exists).to.be.false();
    });
  });

  describe(`Route DELETE ${routes.payments}{id}`, () => {
    before(() => {
      if (!previuosPaymentCreatedId) {
        throw new Error('Payment not created');
      }
    })

    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .del(routes.payments + previuosPaymentCreatedId)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .del(routes.payments + previuosPaymentCreatedId)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned payment found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .del(routes.payments + previuosPaymentCreatedId)
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid payment id', async () => {
      await client
        .del(routes.payments + 'invalid-campaign-id')
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing payment id', async () => {
      await client
        .del(routes.payments + 'afb5ec4a-644d-4825-3333-622f4f120eed')
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should delete the payment', async () => {
      await client
        .del(routes.payments + previuosPaymentCreatedId)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const exists = await paymentRepository.exists(previuosPaymentCreatedId!);
      expect(exists).to.be.false();
    });
  });

  describe(`Route PATCH ${routes.cancelCampaign}{id}`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .patch(routes.cancelCampaign + campaignId)
        .query({newId: notifyNewId})
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .patch(routes.cancelCampaign + campaignId)
        .query({newId: notifyNewId})
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned campaigns found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .patch(routes.cancelCampaign + campaignId)
        .query({newId: notifyNewId})
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid campaign id', async () => {
      await client
        .patch(routes.cancelCampaign + 'invalid-campaign-id')
        .query({newId: notifyNewId})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing campaign id', async () => {
      await client
        .patch(routes.cancelCampaign + 'afb5ec4a-644d-4825-3333-622f4f120eed')
        .query({newId: notifyNewId})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for without new id', async () => {
      await client
        .patch(routes.cancelCampaign + campaignId)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 400 for invalid new id', async () => {
      await client
        .patch(routes.cancelCampaign + campaignId)
        .query({newId: 'invalid-id'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing new id', async () => {
      await client
        .patch(routes.cancelCampaign + campaignId)
        .query({newId: 'afb5ec4a-644d-4825-3333-622f4f120eed'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 409 for draft project', async () => {
      await projectRepository.updateById(relatedProjectId, {
        state: ProjectState.DRAFT
      })

      await client
        .patch(routes.cancelCampaign + campaignId)
        .query({newId: notifyNewId})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(409);
    });

    it('Should throw 409 for in-post-request project', async () => {
      await projectRepository.updateById(relatedProjectId, {
        state: ProjectState.IN_POST_REQUEST
      })

      await client
        .patch(routes.cancelCampaign + campaignId)
        .query({newId: notifyNewId})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(409);
    });

    it('Should successfully cancel an active campaign', async () => {
      await projectRepository.updateById(relatedProjectId, {
        state: ProjectState.ACTIVE
      })

      await client
        .patch(routes.cancelCampaign + campaignId)
        .query({newId: notifyNewId})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const campaign = await campaignRepository.findById(campaignId);
      expect(campaign.state).to.equal(CampaignState.CANCELED);
    });
  });
});
