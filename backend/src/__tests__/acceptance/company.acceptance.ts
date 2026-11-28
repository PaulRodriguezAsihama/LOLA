/* eslint-disable @typescript-eslint/no-unused-vars */
import {Client, expect, sinon} from '@loopback/testlab';
import _ from 'lodash';
import {CattleTokenApplication} from '../../application';
import {FileStorage} from '../../models';
import {LocalStorageService} from '../../services/local-storage.service';
import {createLoginTestUsers, login, loginAsUser} from '../helpers/auth.helpers';
import {companyId, newTeamMemberTest, selectTeamMemberTest, teamMemberToUpdate, updateSelectTeamMemberTest, updateTeamMemberTest} from '../helpers/company.helpers';
import {loadEmptyProjectsFromJson, unloadEmptyProjectsFromJson, userWithFullProjects, userWithoutProjects, userWithProjects} from '../helpers/project.helpers';
import {companyRepository, teamMemberRepository} from '../helpers/repository.helpers';
import {setupApplication} from '../helpers/test-helper';
import {fakeFilePath, loadFileStoragesFromJson, unloadFileStoragesFromJson} from '../helpers/user-verification.helper';
import {loadUsersFromJson, unloadUsersFromJson} from '../helpers/user.helper';

describe('Companies (acceptance)', () => {
  let app: CattleTokenApplication;
  let client: Client;
  let deleteTestUsers: () => Promise<void>;
  let userToken: string;
  let userWithProjectsToken: string;
  let userWithTeamMembersToken: string;
  let previousCreatedTeamMemberId: string;
  let previousSelectedTeamMemberId: string;

  let localStorageServiceMock: sinon.SinonStubbedInstance<LocalStorageService>;

  const routes = {
    companies: '/companies/',
    teamMembers: '/team-members/',
    selectedTeamMembers: '/team-members/selected/'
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
    userWithTeamMembersToken = await login(client, userWithFullProjects);
  });
  after(async () => {
    await deleteTestUsers();
    await unloadEmptyProjectsFromJson();
    await unloadUsersFromJson();
    await unloadFileStoragesFromJson();
    await app.stop();
  });

  describe(`Route PATCH ${routes.companies}{id}`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({name: 'Naughty Dogs'})
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({name: 'Naughty Dogs'})
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned projects found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .patch(routes.companies + companyId)
        .send({name: 'Naughty Dogs'})
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid company id', async () => {
      await client
        .patch(routes.companies + 'invalid-company-id')
        .send({name: 'Naughty Dogs'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing company id', async () => {
      await client
        .patch(routes.companies + 'afb5ec4a-644d-4825-3333-622f4f120eed')
        .send({name: 'Naughty Dogs'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should return 400 without body', async () => {
      await client
        .patch(routes.companies + companyId)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should accept empty body', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);
    });

    it('Should update the company name', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({name: 'Company Name'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const compay = await companyRepository.findById(companyId);
      expect(compay.name).to.equal('Company Name');
    });

    it('Should throw 422 for more 64 characters name', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({name: 'C'.repeat(65)})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the company description', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({description: 'Company Description'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const compay = await companyRepository.findById(companyId);
      expect(compay.description).to.equal('Company Description');
    });

    it('Should update to 550 characters description', async () => {
      const description = 'C'.repeat(550);
      await client
        .patch(routes.companies + companyId)
        .send({description})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const compay = await companyRepository.findById(companyId);
      expect(compay.description).to.equal(description);
    });

    it('Should throw 422 for more 600 characters description', async () => {
      const description = 'C'.repeat(601);
      await client
        .patch(routes.companies + companyId)
        .send({description})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the company team description', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({teamDescription: 'Company Description'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const compay = await companyRepository.findById(companyId);
      expect(compay.teamDescription).to.equal('Company Description');
    });

    it('Should throw 422 for more 255 characters team description', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({teamDescription: 'C'.repeat(256)})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the company channels', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({
          channels: [
            {type: 'twitter', content: '@twitteruserlink'},
            {type: 'linkedin', content: 'linkedinuserlink'},
          ]
        })
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const compay = await companyRepository.findById(companyId, {include: ['channels']});
      expect(compay.channels).to.have.length(2);
      expect(compay.channels![0].type).to.equalOneOf('twitter', 'linkedin');
      expect(compay.channels![1].type).to.equalOneOf('twitter', 'linkedin');
    });

    it('Should throw 422 for channel without type', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({
          channels: [
            {content: '@twitteruserlink'},
            {type: 'linkedin', content: 'linkedinuserlink'},
          ]
        })
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for type with more 32 characters', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({
          channels: [
            {type: 'l'.repeat(33), content: '@twitteruserlink'},
            {type: 'linkedin', content: 'linkedinuserlink'},
          ]
        })
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channel without content', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({
          channels: [
            {type: 'twitter'},
            {type: 'linkedin', content: 'linkedinuserlink'},
          ]
        })
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channel content with more 255 characters', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({
          channels: [
            {type: 'twitter', content: '3'.repeat(256)},
            {type: 'linkedin', content: 'linkedinuserlink'},
          ]
        })
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the location', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({location: {lat: 5, lng: 4}})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const company = await companyRepository.findById(companyId, {include: ['locations']});
      expect(company.locations?.length).to.equal(1);
      expect(parseFloat(company.locations?.[0].lat ?? '0')).to.equal(5);
      expect(parseFloat(company.locations?.[0].lng ?? '0')).to.equal(4);
    });

    it('Should update an existing location', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({location: {lat: 10, lng: 14}})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const company = await companyRepository.findById(companyId, {include: ['locations']});
      expect(company.locations?.length).to.equal(1);
      expect(parseFloat(company.locations?.[0].lat ?? '0')).to.equal(10);
      expect(parseFloat(company.locations?.[0].lng ?? '0')).to.equal(14);
    });

    it('Should throw 422 for location without longitude', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({location: {lat: 5}})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for location without latitude', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({location: {lng: 5}})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for location with latitude under -90', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({location: {lat: -91, lng: 5}})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for location with latitude over 90', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({location: {lat: 91, lng: 5}})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for location with longitude under -180', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({location: {lat: 6, lng: -181}})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for location with longitude over 180', async () => {
      await client
        .patch(routes.companies + companyId)
        .send({location: {lat: 6, lng: 181}})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });
  });

  describe(`Route PATCH ${routes.companies}{companyId}/new-team-member`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(newTeamMemberTest))
        .attach('profileImage', fakeFilePath)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(newTeamMemberTest))
        .attach('profileImage', fakeFilePath)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned projects found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(newTeamMemberTest))
        .attach('profileImage', fakeFilePath)
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid company id', async () => {
      await client
        .post(routes.companies + 'invalid-company-id' + '/new-team-member')
        .field('teamMemberData', JSON.stringify(newTeamMemberTest))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing company id', async () => {
      await client
        .post(routes.companies + 'afb5ec4a-644d-4825-3333-622f4f120eed' + '/new-team-member')
        .field('teamMemberData', JSON.stringify(newTeamMemberTest))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 422 for empty data', async () => {
      await client
        .post(routes.companies + companyId + '/new-team-member')
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for empty file', async () => {
      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(newTeamMemberTest))
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 400 for wrong file name', async () => {
      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(newTeamMemberTest))
        .attach('profileImages', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 400 for more than one file', async () => {
      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(newTeamMemberTest))
        .attach('profileImage', fakeFilePath)
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 422 for user without name', async () => {
      const {name, ...invalidData} = newTeamMemberTest;

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without last name', async () => {
      const {lastName, ...invalidData} = newTeamMemberTest;

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without email', async () => {
      const {email, ...invalidData} = newTeamMemberTest;

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without position', async () => {
      const {position, ...invalidData} = newTeamMemberTest;

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without experience', async () => {
      const {experience, ...invalidData} = newTeamMemberTest;

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without channels', async () => {
      const {channels, ...invalidData} = newTeamMemberTest;

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for name with less 3 characters', async () => {
      const invalidData = {...newTeamMemberTest, name: 'Da'};

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for name with more 64 characters', async () => {
      const invalidData = {...newTeamMemberTest, name: 'r'.repeat(65)};

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for name with numbers or special characters', async () => {
      const invalidData = {...newTeamMemberTest, name: 'Dan23 123@'};

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for last name with less 3 characters', async () => {
      const invalidData = {...newTeamMemberTest, lastName: 'Da'};

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for last name with more 64 characters', async () => {
      const invalidData = {...newTeamMemberTest, lastName: 'r'.repeat(65)};

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for last name with numbers or special characters', async () => {
      const invalidData = {...newTeamMemberTest, lastName: 'Da231 @345dscv'};

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for invalid format email', async () => {
      const invalidData = {...newTeamMemberTest, email: 'invalid@email'};

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 409 for already existing email', async () => {
      const invalidData = {...newTeamMemberTest, email: 'gchadwyckd@cbc.ca'};

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(409);
    });

    it('Should throw 422 for position with more 64 characters', async () => {
      const invalidData = {...newTeamMemberTest, position: 'i'.repeat(65)};

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for experience with more 255 characters', async () => {
      const invalidData = {...newTeamMemberTest, experience: 'i'.repeat(256)};

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channels without type', async () => {
      const invalidData = {
        ...newTeamMemberTest, channels: [
          {content: '@twitteruserlink'},
          {type: 'linkedin', content: 'linkedinuserlink'},
        ]
      };

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channels type with more 32 characters', async () => {
      const invalidData = {
        ...newTeamMemberTest, channels: [
          {type: '8'.repeat(33), content: '@twitteruserlink'},
          {type: 'linkedin', content: 'linkedinuserlink'},
        ]
      };

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channels without content', async () => {
      const invalidData = {
        ...newTeamMemberTest, channels: [
          {type: 'twitter'},
          {type: 'linkedin', content: 'linkedinuserlink'},
        ]
      };

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channels content with more 255 characters', async () => {
      const invalidData = {
        ...newTeamMemberTest, channels: [
          {type: 'twitter', content: 'e'.repeat(256)},
          {type: 'linkedin', content: 'linkedinuserlink'},
        ]
      };

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should create a new team member', async () => {
      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify(newTeamMemberTest))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(200);

      const company = await companyRepository.findById(companyId, {
        include: ['teamMembers']
      });
      expect(company.teamMembers).to.have.length(1);
      previousCreatedTeamMemberId = company.teamMembers![0].id;
    });

    it('Should throw 400 for creating more than 3 team members', async () => {

      for (let i = 1; i <= 2; i++) {
        await client
          .post(routes.companies + companyId + '/new-team-member')
          .field('teamMemberData', JSON.stringify({...newTeamMemberTest, email: `testjohndoe${i}@gmail.com`}))
          .attach('profileImage', fakeFilePath)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(200);
      }

      await client
        .post(routes.companies + companyId + '/new-team-member')
        .field('teamMemberData', JSON.stringify({...newTeamMemberTest, email: 'testjohndoe3@gmail.com'}))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });
  });

  describe(`Route PUT ${routes.teamMembers}{id}`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(updateTeamMemberTest)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(updateTeamMemberTest)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned team members found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(updateTeamMemberTest)
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid team member id', async () => {
      await client
        .put(routes.teamMembers + 'invalid-team-member-id')
        .send(updateTeamMemberTest)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing team member id', async () => {
      await client
        .put(routes.teamMembers + 'afb5ec4a-644d-4825-3333-622f4f120eed')
        .send(updateTeamMemberTest)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 without body', async () => {
      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 422 for empty body', async () => {
      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send({})
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without name', async () => {
      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(_.omit(updateTeamMemberTest, 'name'))
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without last name', async () => {
      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(_.omit(updateTeamMemberTest, 'lastName'))
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without email', async () => {
      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(_.omit(updateTeamMemberTest, 'email'))
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without position', async () => {
      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(_.omit(updateTeamMemberTest, 'position'))
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without experience', async () => {
      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(_.omit(updateTeamMemberTest, 'experience'))
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without channels', async () => {
      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(_.omit(updateTeamMemberTest, 'channels'))
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for name with less 3 characters', async () => {
      const invalidData = {...updateTeamMemberTest, name: 'Da'};

      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(invalidData)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for name with more 64 characters', async () => {
      const invalidData = {...updateTeamMemberTest, name: 'r'.repeat(65)};

      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(invalidData)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for name with numbers or special characters', async () => {
      const invalidData = {...updateTeamMemberTest, name: 'Dan23 123@'};

      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(invalidData)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for last name with less 3 characters', async () => {
      const invalidData = {...updateTeamMemberTest, lastName: 'Da'};

      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(invalidData)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for last name with more 64 characters', async () => {
      const invalidData = {...updateTeamMemberTest, lastName: 'r'.repeat(65)};

      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(invalidData)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for last name with numbers or special characters', async () => {
      const invalidData = {...updateTeamMemberTest, lastName: 'Da231 @345dscv'};

      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(invalidData)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for invalid format email', async () => {
      const invalidData = {...updateTeamMemberTest, email: 'invalid@email'};

      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(invalidData)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for position with more 64 characters', async () => {
      const invalidData = {...updateTeamMemberTest, position: 'i'.repeat(65)};

      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(invalidData)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for experience with more 255 characters', async () => {
      const invalidData = {...updateTeamMemberTest, experience: 'i'.repeat(256)};

      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(invalidData)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channels without type', async () => {
      const invalidData = {
        ...updateTeamMemberTest, channels: [
          {content: '@twitteruserlink'},
          {type: 'linkedin', content: 'linkedinuserlink'},
        ]
      };

      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(invalidData)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channels type with more 32 characters', async () => {
      const invalidData = {
        ...updateTeamMemberTest, channels: [
          {type: '8'.repeat(33), content: '@twitteruserlink'},
          {type: 'linkedin', content: 'linkedinuserlink'},
        ]
      };

      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(invalidData)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channels without content', async () => {
      const invalidData = {
        ...updateTeamMemberTest, channels: [
          {type: 'twitter'},
          {type: 'linkedin', content: 'linkedinuserlink'},
        ]
      };

      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(invalidData)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channels content with more 255 characters', async () => {
      const invalidData = {
        ...updateTeamMemberTest, channels: [
          {type: 'twitter', content: 'e'.repeat(256)},
          {type: 'linkedin', content: 'linkedinuserlink'},
        ]
      };

      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(invalidData)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update a team member', async () => {
      await client
        .put(routes.teamMembers + teamMemberToUpdate)
        .send(updateTeamMemberTest)
        .auth(userWithTeamMembersToken, {type: 'bearer'})
        .expect(204);

      const teamMember = await teamMemberRepository.findById(teamMemberToUpdate, {
        include: [{
          relation: 'user',
          scope: {
            include: [{
              relation: 'channels'
            }]
          }
        }]
      });
      expect(teamMember.user.name).to.equal(updateTeamMemberTest.name);
      expect(teamMember.user.email).to.equal(updateTeamMemberTest.email);
      expect(teamMember.user.lastName).to.equal(updateTeamMemberTest.lastName);
      expect(teamMember.position).to.equal(updateTeamMemberTest.position);
      expect(teamMember.experience).to.equal(updateTeamMemberTest.experience);
      expect(teamMember.user.channels).to.has.length(2);

      const firstChannel = teamMember.user.channels![0];
      const secondChannel = teamMember.user.channels![1];
      expect(firstChannel.content).to.equal(updateTeamMemberTest.channels.find(c => c.type === firstChannel.type)?.content);
      expect(secondChannel.content).to.equal(updateTeamMemberTest.channels.find(c => c.type === secondChannel.type)?.content);
    });
  });

  describe(`Route PATCH ${routes.teamMembers}{id}/profile`, () => {
    before(async () => {
      if (!previousCreatedTeamMemberId) {
        throw new Error('Previous created team member id not found');
      }
    });

    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .patch(routes.teamMembers + previousCreatedTeamMemberId + '/profile')
        .attach('profileImage', fakeFilePath)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .patch(routes.teamMembers + previousCreatedTeamMemberId + '/profile')
        .attach('profileImage', fakeFilePath)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned team members found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .patch(routes.teamMembers + previousCreatedTeamMemberId + '/profile')
        .attach('profileImage', fakeFilePath)
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid team member id', async () => {
      await client
        .patch(routes.teamMembers + 'invalid-team-member-id/profile')
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing company id', async () => {
      await client
        .patch(routes.teamMembers + 'afb5ec4a-644d-4825-3333-622f4f120eed/profile')
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for wrong file name', async () => {
      await client
        .patch(routes.teamMembers + previousCreatedTeamMemberId + '/profile')
        .attach('profile', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 400 with more than one file', async () => {
      await client
        .patch(routes.teamMembers + previousCreatedTeamMemberId + '/profile')
        .attach('profileImage', fakeFilePath)
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should sucessfully udpate the file', async () => {
      await client
        .patch(routes.teamMembers + previousCreatedTeamMemberId + '/profile')
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const teamMember = await teamMemberRepository.findById(previousCreatedTeamMemberId, {
        include: [
          {relation: 'user'}
        ]
      });
      expect(teamMember.user.profileId).to.equal('0be3f0fd-df8c-46bc-a5ad-2288a02a93e4');
    });
  });

  describe(`Route DELETE ${routes.teamMembers}{id}`, () => {
    before(async () => {
      if (!previousCreatedTeamMemberId) {
        throw new Error('Previous team members id not found');
      }
    });

    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .del(routes.teamMembers + previousCreatedTeamMemberId)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .del(routes.teamMembers + previousCreatedTeamMemberId)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned team members found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .del(routes.teamMembers + previousCreatedTeamMemberId)
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid team member id', async () => {
      await client
        .del(routes.teamMembers + 'invalid-team-member-id')
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing team member id', async () => {
      await client
        .del(routes.teamMembers + 'afb5ec4a-644d-4825-3333-622f4f120eed')
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should successfully delete a created team member', async () => {
      await client
        .del(routes.teamMembers + previousCreatedTeamMemberId)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const teamMemberExists = await teamMemberRepository.exists(previousCreatedTeamMemberId);
      expect(teamMemberExists).to.be.false();
    });
  });

  describe(`Route PATCH ${routes.companies}{companyId}/select-team-member`, () => {
    before(async () => {
      await unloadEmptyProjectsFromJson();
      await unloadUsersFromJson();
      await unloadFileStoragesFromJson();

      await loadFileStoragesFromJson();
      await loadUsersFromJson();
      await loadEmptyProjectsFromJson();
    })

    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(selectTeamMemberTest))
        .attach('profileImage', fakeFilePath)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(selectTeamMemberTest))
        .attach('profileImage', fakeFilePath)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned projects found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(selectTeamMemberTest))
        .attach('profileImage', fakeFilePath)
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid company id', async () => {
      await client
        .post(routes.companies + 'invalid-company-id' + '/select-team-member')
        .field('teamMemberData', JSON.stringify(selectTeamMemberTest))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing company id', async () => {
      await client
        .post(routes.companies + 'afb5ec4a-644d-4825-3333-622f4f120eed' + '/select-team-member')
        .field('teamMemberData', JSON.stringify(selectTeamMemberTest))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 422 for empty data', async () => {
      await client
        .post(routes.companies + companyId + '/select-team-member')
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for empty file', async () => {
      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(selectTeamMemberTest))
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 400 for wrong file name', async () => {
      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(selectTeamMemberTest))
        .attach('profileImages', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 400 for more than one file', async () => {
      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(selectTeamMemberTest))
        .attach('profileImage', fakeFilePath)
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 422 for user without userId', async () => {
      const {userId, ...invalidData} = selectTeamMemberTest;

      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without position', async () => {
      const {position, ...invalidData} = selectTeamMemberTest;

      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without experience', async () => {
      const {experience, ...invalidData} = selectTeamMemberTest;

      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without channels', async () => {
      const {channels, ...invalidData} = selectTeamMemberTest;

      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for invalid format user id', async () => {
      const invalidData = {...selectTeamMemberTest, userId: 'invalid-user-id'};

      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 404 for no existing user id', async () => {
      const invalidData = {...selectTeamMemberTest, userId: '8895f9a2-5583-4906-9cba-b79a0b09c692'};

      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 422 for experience with more 255 characters', async () => {
      const invalidData = {...selectTeamMemberTest, experience: 'i'.repeat(256)};

      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channels without type', async () => {
      const invalidData = {
        ...selectTeamMemberTest, channels: [
          {content: '@twitteruserlink'},
          {type: 'linkedin', content: 'linkedinuserlink'},
        ]
      };

      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channels type with more 32 characters', async () => {
      const invalidData = {
        ...selectTeamMemberTest, channels: [
          {type: '8'.repeat(33), content: '@twitteruserlink'},
          {type: 'linkedin', content: 'linkedinuserlink'},
        ]
      };

      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channels without content', async () => {
      const invalidData = {
        ...selectTeamMemberTest, channels: [
          {type: 'twitter'},
          {type: 'linkedin', content: 'linkedinuserlink'},
        ]
      };

      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channels content with more 255 characters', async () => {
      const invalidData = {
        ...selectTeamMemberTest, channels: [
          {type: 'twitter', content: 'e'.repeat(256)},
          {type: 'linkedin', content: 'linkedinuserlink'},
        ]
      };

      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(invalidData))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should successfully select a team member', async () => {
      await client
        .post(routes.companies + companyId + '/select-team-member')
        .field('teamMemberData', JSON.stringify(selectTeamMemberTest))
        .attach('profileImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(200)
        .expect(resp => {
          expect(resp.body).to.has.property('id');
          previousSelectedTeamMemberId = resp.body.id;
        });

      const company = await companyRepository.findById(companyId, {
        include: ['teamMembers']
      });
      expect(company.teamMembers?.length).to.greaterThan(0);
    });
  });

  describe(`Route PUT ${routes.selectedTeamMembers}{id}`, () => {
    before(async () => {
      if (!previousSelectedTeamMemberId) {
        throw new Error('Previous team members id not found');
      }
    });

    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .put(routes.selectedTeamMembers + previousSelectedTeamMemberId)
        .send(updateSelectTeamMemberTest)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .put(routes.selectedTeamMembers + previousSelectedTeamMemberId)
        .send(updateSelectTeamMemberTest)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned team members found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .put(routes.selectedTeamMembers + previousSelectedTeamMemberId)
        .send(updateSelectTeamMemberTest)
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid team member id', async () => {
      await client
        .put(routes.selectedTeamMembers + 'invalid-team-member-id')
        .send(updateSelectTeamMemberTest)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing team member id', async () => {
      await client
        .put(routes.selectedTeamMembers + 'afb5ec4a-644d-4825-3333-622f4f120eed')
        .send(updateSelectTeamMemberTest)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 without body', async () => {
      await client
        .put(routes.selectedTeamMembers + previousSelectedTeamMemberId)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 422 for empty body', async () => {
      await client
        .put(routes.selectedTeamMembers + previousSelectedTeamMemberId)
        .send({})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without position', async () => {
      await client
        .put(routes.selectedTeamMembers + previousSelectedTeamMemberId)
        .send(_.omit(updateSelectTeamMemberTest, 'position'))
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without experience', async () => {
      await client
        .put(routes.selectedTeamMembers + previousSelectedTeamMemberId)
        .send(_.omit(updateSelectTeamMemberTest, 'experience'))
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for user without channels', async () => {
      await client
        .put(routes.selectedTeamMembers + previousSelectedTeamMemberId)
        .send(_.omit(updateSelectTeamMemberTest, 'channels'))
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for position with more 64 characters', async () => {
      const invalidData = {...updateSelectTeamMemberTest, position: 'i'.repeat(65)};

      await client
        .put(routes.selectedTeamMembers + previousSelectedTeamMemberId)
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for experience with more 255 characters', async () => {
      const invalidData = {...updateSelectTeamMemberTest, experience: 'i'.repeat(256)};

      await client
        .put(routes.selectedTeamMembers + previousSelectedTeamMemberId)
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channels without type', async () => {
      const invalidData = {
        ...updateSelectTeamMemberTest, channels: [
          {content: '@twitteruserlink'},
          {type: 'linkedin', content: 'linkedinuserlink'},
        ]
      };

      await client
        .put(routes.selectedTeamMembers + previousSelectedTeamMemberId)
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channels type with more 32 characters', async () => {
      const invalidData = {
        ...updateSelectTeamMemberTest, channels: [
          {type: '8'.repeat(33), content: '@twitteruserlink'},
          {type: 'linkedin', content: 'linkedinuserlink'},
        ]
      };

      await client
        .put(routes.selectedTeamMembers + previousSelectedTeamMemberId)
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channels without content', async () => {
      const invalidData = {
        ...updateSelectTeamMemberTest, channels: [
          {type: 'twitter'},
          {type: 'linkedin', content: 'linkedinuserlink'},
        ]
      };

      await client
        .put(routes.selectedTeamMembers + previousSelectedTeamMemberId)
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for channels content with more 255 characters', async () => {
      const invalidData = {
        ...updateSelectTeamMemberTest, channels: [
          {type: 'twitter', content: 'e'.repeat(256)},
          {type: 'linkedin', content: 'linkedinuserlink'},
        ]
      };

      await client
        .put(routes.selectedTeamMembers + previousSelectedTeamMemberId)
        .send(invalidData)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update a team member', async () => {
      await client
        .put(routes.selectedTeamMembers + previousSelectedTeamMemberId)
        .send(updateSelectTeamMemberTest)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const teamMember = await teamMemberRepository.findById(previousSelectedTeamMemberId, {
        include: [{
          relation: 'user',
          scope: {
            include: [{
              relation: 'channels'
            }]
          }
        }]
      });
      expect(teamMember.position).to.equal(updateSelectTeamMemberTest.position);
      expect(teamMember.experience).to.equal(updateSelectTeamMemberTest.experience);
      expect(teamMember.user.channels).to.has.length(2);

      const firstChannel = teamMember.user.channels![0];
      const secondChannel = teamMember.user.channels![1];
      expect(firstChannel.content).to.equal(updateSelectTeamMemberTest.channels.find(c => c.type === firstChannel.type)?.content);
      expect(secondChannel.content).to.equal(updateSelectTeamMemberTest.channels.find(c => c.type === secondChannel.type)?.content);
    });
  });

  ['aboutUsImage', 'contactsImage'].forEach(suffix => {
    describe(`Route PATCH ${routes.companies}{id}/${suffix}`, () => {
      it('Should throw 401 for unauthorized requests', async () => {
        await client
          .patch(routes.companies + companyId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .expect(401);
      });

      it('Should throw 403 for normal users', async () => {
        await client
          .patch(routes.companies + companyId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .auth(userToken, {type: 'bearer'})
          .expect(403);
      });

      it('Should throw 404 for no owned companies found', async () => {
        const token = await login(client, userWithoutProjects)

        await client
          .patch(routes.companies + companyId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .auth(token, {type: 'bearer'})
          .expect(404);
      });

      it('Should throw 400 for invalid company id', async () => {
        await client
          .patch(routes.companies + 'invalid-project-id/' + suffix)
          .attach(suffix, fakeFilePath)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(400);
      });

      it('Should throw 404 for no existing company id', async () => {
        await client
          .patch(routes.companies + 'afb5ec4a-644d-4825-3333-622f4f120eed/' + suffix)
          .attach(suffix, fakeFilePath)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(404);
      });

      it('Should throw 400 for wrong file name', async () => {
        await client
          .patch(routes.companies + companyId + '/' + suffix)
          .attach(suffix + 's', fakeFilePath)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(400);
      });

      it('Should throw 400 with more than one file', async () => {
        await client
          .patch(routes.companies + companyId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .attach(suffix, fakeFilePath)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(400);
      });

      it('Should sucessfully save the file', async () => {
        await client
          .patch(routes.companies + companyId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(204);

        const company = await companyRepository.findById(companyId, {
          include: [
            {relation: 'companyFileStorages', scope: {where: {tag: suffix}}}
          ]
        });
        expect(company.companyFileStorages).to.have.length(1);
      });

      it('Should sucessfully replace the file', async () => {
        await client
          .patch(routes.companies + companyId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(204);

        const company = await companyRepository.findById(companyId, {
          include: [
            {relation: 'companyFileStorages', scope: {where: {tag: suffix}}}
          ]
        });
        expect(company.companyFileStorages).to.have.length(1);
      });
    });

    describe(`Route DELETE ${routes.companies}{id}/${suffix}`, () => {
      it('Should throw 401 for unauthorized requests', async () => {
        await client
          .del(routes.companies + companyId + '/' + suffix)
          .expect(401);
      });

      it('Should throw 403 for normal users', async () => {
        await client
          .del(routes.companies + companyId + '/' + suffix)
          .auth(userToken, {type: 'bearer'})
          .expect(403);
      });

      it('Should throw 404 for no owned companies found', async () => {
        const token = await login(client, userWithoutProjects)

        await client
          .del(routes.companies + companyId + '/' + suffix)
          .auth(token, {type: 'bearer'})
          .expect(404);
      });

      it('Should throw 400 for invalid company id', async () => {
        await client
          .del(routes.companies + 'invalid-project-id/' + suffix)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(400);
      });

      it('Should throw 404 for no existing company id', async () => {
        await client
          .del(routes.companies + 'afb5ec4a-644d-4825-3333-622f4f120eed/' + suffix)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(404);
      });

      it('Should successfully delete a company file', async () => {
        await client
          .del(routes.companies + companyId + '/' + suffix)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(204);
      });

      it('Should throw 404 for no existing company file', async () => {
        await client
          .del(routes.companies + companyId + '/' + suffix)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(404);
      });
    });
  });
});
