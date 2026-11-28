import {Client, expect, sinon} from '@loopback/testlab';
import moment from 'moment';
import {CattleTokenApplication} from '../../application';
import {fullProjectSchema} from '../../controllers/schemas/project.schema';
import {ProjectState} from '../../enums';
import {FileStorage, Project} from '../../models';
import {LocalStorageService} from '../../services/local-storage.service';
import {createLoginTestUsers, login, loginAsAdmin, loginAsSuper, loginAsUser} from '../helpers/auth.helpers';
import {campaignTokenAddress, deleteProjectsById, fullEmptyprojectId, fullProjectId, loadEmptyProjectsFromJson, newTestAudit, noOwnedProjectFile, projectId, projectTokenAddress, unloadEmptyProjectsFromJson, userWithFullProjects, userWithoutProjects, userWithProjects} from '../helpers/project.helpers';
import {campaignRepository, paymentRepository, projectFileStorageRepository, projectRepository} from '../helpers/repository.helpers';
import {setupApplication, validatePaginated} from '../helpers/test-helper';
import {fakeFilePath, loadFileStoragesFromJson, unloadFileStoragesFromJson} from '../helpers/user-verification.helper';
import {loadUsersFromJson, unloadUsersFromJson} from '../helpers/user.helper';

describe('Projects (acceptance)', () => {
  let app: CattleTokenApplication;
  let client: Client;
  let deleteTestUsers: () => Promise<void>;
  let superToken: string;
  let adminToken: string;
  let userToken: string;
  let userWithProjectsToken: string;
  let userWithFullProjectsToken: string;
  let previuosAuditCreatedId: string;

  let localStorageServiceMock: sinon.SinonStubbedInstance<LocalStorageService>;

  const routes = {
    projets: '/projects/',
    audits: '/audits/',
    testProjects: '/projects/test/',
    projectVisits: '/projects/visits/',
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
    await loadEmptyProjectsFromJson();

    userWithProjectsToken = await login(client, userWithProjects);
    userWithFullProjectsToken = await login(client, userWithFullProjects);
  });
  after(async () => {
    await deleteTestUsers();
    await unloadEmptyProjectsFromJson();
    await unloadFileStoragesFromJson();
    await unloadUsersFromJson();
    await app.stop();
  });

  describe(`Route GET ${routes.projets}`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .get(routes.projets)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .get(routes.projets)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should return only owned projects', async () => {
      await client
        .get(routes.projets)
        .auth(adminToken, {type: 'bearer'})
        .expect(200)
        .expect(resp => {
          expect(resp.body).not.be.null();
          expect(resp.body.count).to.equal(0);
          expect(resp.body.data).to.be.empty();
        });
    });

    it('Should return all projects for super', async () => {
      await client
        .get(routes.projets)
        .auth(superToken, {type: 'bearer'})
        .expect(200)
        .expect(resp => {
          expect(resp.body).not.be.null();
          expect(resp.body.count).to.greaterThan(0);
          expect(resp.body.data.length).to.greaterThan(0);
        });
    });

    it('Should return paginated results', async () => {
      await client
        .get(routes.projets)
        .auth(superToken, {type: 'bearer'})
        .expect(200)
        .expect(resp => {
          validatePaginated(resp);
        });
    });

    it('Should return 10 items by default', async () => {
      await client
        .get(routes.projets)
        .auth(superToken, {type: 'bearer'})
        .expect(200)
        .expect(resp => {
          expect(resp.body.data.length <= 10);
          expect(resp.body.pageSize).to.equal(10);
        });
    });

    it('Should sucessfully apply limit filter', async () => {
      const filter = JSON.stringify({limit: 2});

      await client
        .get(routes.projets)
        .auth(superToken, {type: 'bearer'})
        .query({filter})
        .expect(200)
        .expect(resp => {
          expect(resp.body.data.length <= 2);
          expect(resp.body.pageSize).to.equal(2);
        });
    });

    it('Should sucessfully apply where filter', async () => {
      const filter = JSON.stringify({where: {companyId: '8895f9a2-5583-4906-9cba-b79a0b09c692'}});

      await client
        .get(routes.projets)
        .auth(superToken, {type: 'bearer'})
        .query({filter})
        .expect(200)
        .expect(resp => {
          expect(resp.body.data.length).to.greaterThan(0);
          resp.body.data.map((data: Project) => {
            expect(data.companyId).to.equal('8895f9a2-5583-4906-9cba-b79a0b09c692');
          })
        });
    });

    it('Should return empty with invalid where filter', async () => {
      const filter = JSON.stringify({where: {state: 'forgotten'}});

      await client
        .get(routes.projets)
        .auth(superToken, {type: 'bearer'})
        .query({filter})
        .expect(200)
        .expect(resp => {
          expect(resp.body.data.length).to.equal(0);
          expect(resp.body.count).to.equal(0);
        });
    });

    it('Should throw 400 for include filter', async () => {
      const filter = JSON.stringify({include: ['company']});

      await client
        .get(routes.projets)
        .auth(superToken, {type: 'bearer'})
        .query({filter})
        .expect(400);
    });
  });

  describe(`Route GET ${routes.projets}{id}`, () => {
    it('Should return a project by id', async () => {
      await client
        .get(routes.projets + projectId)
        .expect(200);
    });

    it('Should return with include filter', async () => {
      const filter = JSON.stringify({include: ['company', 'tokens']});

      await client
        .get(routes.projets + projectId)
        .query({filter})
        .expect(200)
        .expect(resp => {
          expect(resp.body).not.be.null();
          expect(resp.body.company).not.be.null();
          expect(resp.body.tokens.length).to.greaterThan(0);
        });;
    });

    it('Should throw 400 for where filter', async () => {
      const filter = JSON.stringify({where: {state: 'draft'}});

      await client
        .get(routes.projets + projectId)
        .query({filter})
        .expect(400);
    });

    it('Should throw 400 with invalid project id', async () => {
      await client
        .get(routes.projets + 'invalid-id')
        .expect(400);
    });

    it('Should throw 404 for no existing project id', async () => {
      await client
        .get(routes.projets + 'afb5ec4a-644d-4825-3333-622f4f120eed')
        .expect(404);
    });
  });

  describe(`Route GET ${routes.projets}{id} for projects with contract addresses`, () => {
    before(async () => {
      await projectRepository.updateById(fullProjectId, {
        contractAddress: projectTokenAddress,
        state: ProjectState.ACTIVE
      })
      await projectRepository.campaigns(fullProjectId).patch({
        contractAddress: campaignTokenAddress
      });
    });

    after(async () => {
      await projectRepository.updateById(fullProjectId, {
        contractAddress: undefined,
        state: ProjectState.DRAFT
      })
      await projectRepository.campaigns(fullProjectId).patch({
        contractAddress: undefined
      });
    })

    it('should return successfully without includes', async () => {
      await client
        .get(routes.projets + fullProjectId)
        .expect(200)
        .expect(resp => {
          expect(resp.body).not.be.null();
        });
    });
  });

  describe(`Route GET ${routes.projectVisits}{id}`, () => {
    it('Should register a new visit to project', async () => {
      const previousVisits = (await projectRepository.findById(projectId)).visits ?? [];

      await client
        .patch(routes.projectVisits + projectId)
        .expect(204);

      let projectVisits = await projectRepository.visits(projectId).find();
      expect(projectVisits.length).be.equal(previousVisits.length + 1);

      await client
        .patch(routes.projectVisits + projectId)
        .expect(204);

      projectVisits = await projectRepository.visits(projectId).find();
      expect(projectVisits.length).be.equal(previousVisits.length + 2);
    });

    it('Should throw 400 with invalid project id', async () => {
      await client
        .patch(routes.projectVisits + 'invalid-id')
        .expect(400);
    });

    it('Should throw 404 for no existing project id', async () => {
      await client
        .patch(routes.projectVisits + 'afb5ec4a-644d-4825-3333-622f4f120eed')
        .expect(404);
    });
  });

  describe(`Route POST ${routes.projets}`, () => {
    const projectsToDelete: string[] = [];

    after(async () => {
      await deleteProjectsById(projectsToDelete);
    })

    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .post(routes.projets)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .post(routes.projets)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should create a new empty project', async () => {
      await client
        .post(routes.projets)
        .auth(adminToken, {type: 'bearer'})
        .expect(200)
        .expect(resp => {
          expect(resp.body).not.be.null();
          expect(resp.body.company).not.be.null();
          expect(resp.body.campaigns.length).to.equal(1);
          expect(resp.body.tokens.length).to.equal(1);

          projectsToDelete.push(resp.body.id);
        });
    });
  });

  describe(`Route PATCH ${routes.projets}{id}`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({headerTitle: 'New Project'})
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({headerTitle: 'New Project'})
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned projects found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .patch(routes.projets + projectId)
        .send({headerTitle: 'New Project'})
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid project id', async () => {
      await client
        .patch(routes.projets + 'invalid-project-id')
        .send({headerTitle: 'New Project'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing project id', async () => {
      await client
        .patch(routes.projets + 'afb5ec4a-644d-4825-3333-622f4f120eed')
        .send({headerTitle: 'New Project'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should return 400 without body', async () => {
      await client
        .patch(routes.projets + projectId)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should accept empty body', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);
    });

    it('Should update the header title', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({headerTitle: 'New Project'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const project = await projectRepository.findById(projectId);
      expect(project.headerTitle).to.equal('New Project');
    });

    it('Should throw 422 with more than 64 characters in header title', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({headerTitle: 's'.repeat(65)})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the header subtitle', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({headerSubtitle: 'New Project subtitle'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const project = await projectRepository.findById(projectId);
      expect(project.headerSubtitle).to.equal('New Project subtitle');
    });

    it('Should throw 422 with more than 255 characters in header subtitle', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({headerSubtitle: 's'.repeat(256)})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the description title', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({descrTitle: 'New description title'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const project = await projectRepository.findById(projectId);
      expect(project.descrTitle).to.equal('New description title');
    });

    it('Should throw 422 with more than 64 characters in description title', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({descrTitle: 's'.repeat(65)})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the description subtitle', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({descrSubtitle: 'N'.repeat(500)})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const project = await projectRepository.findById(projectId);
      expect(project.descrSubtitle).to.equal('N'.repeat(500));
    });

    it('Should throw 422 with more than 600 characters in description subtitle', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({descrSubtitle: 's'.repeat(601)})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the description video link', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({descrVideoLink: 'https://www.youtube.com/watch/'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const project = await projectRepository.findById(projectId);
      expect(project.descrVideoLink).to.equal('https://www.youtube.com/watch/');
    });

    it('Should throw 422 with more than 255 characters in description video link', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({descrVideoLink: 's'.repeat(256)})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the audits description', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({auditsDescription: 'audits description'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const project = await projectRepository.findById(projectId);
      expect(project.auditsDescription).to.equal('audits description');
    });

    it('Should throw 422 with more than 255 characters in audits description', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({auditsDescription: 's'.repeat(256)})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the news subtitle', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({newsSubtitle: 'news subtitle'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const project = await projectRepository.findById(projectId);
      expect(project.newsSubtitle).to.equal('news subtitle');
    });

    it('Should throw 422 with more than 255 characters in news subtitle', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({newsSubtitle: 's'.repeat(256)})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the color palette id', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({colorPaletteId: 'beda751a-7e71-4bfb-8c24-97738d684e85'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const project = await projectRepository.findById(projectId);
      expect(project.colorPaletteId).to.equal('beda751a-7e71-4bfb-8c24-97738d684e85');
    });

    it('Should throw 422 with invalid format color palette id', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({colorPaletteId: 'invalid-color-palette'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for no existing color palette id', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({colorPaletteId: 'cc267d45-6d1e-4ce1-bdcd-aa759f294dcb'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the font id', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({fontId: '61d062c4-00d2-45a7-8ddf-286e9ef698dc'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const project = await projectRepository.findById(projectId);
      expect(project.fontId).to.equal('61d062c4-00d2-45a7-8ddf-286e9ef698dc');
    });

    it('Should throw 422 with invalid format font id', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({fontId: 'invalid-font-id'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for no existing font id', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({fontId: 'cc267d45-6d1e-4ce1-bdcd-aa759f294dcb'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the project tags', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({tags: ['furniture', 'temporal']})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const project = await projectRepository.findById(projectId);
      expect(project.tags).to.containEql('furniture');
      expect(project.tags).to.containEql('temporal');
    });

    it('Should throw 422 for no array tags', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({tags: 'furniture'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for tags with more 64 characters long', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({tags: ['f'.repeat(65)]})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should update the recovery wallet', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({recoveryWallet: 'J8wgTCZfGYTqXLoWZK9G2PF9Bfbb3mkcLjAmUFEeBTHi'})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const project = await projectRepository.findById(projectId);
      expect(project.recoveryWallet).to.equal('J8wgTCZfGYTqXLoWZK9G2PF9Bfbb3mkcLjAmUFEeBTHi');
    });

    it('Should update the location', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({location: {lat: 5, lng: 4}})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const project = await projectRepository.findById(projectId, {include: ['locations']});
      expect(project.locations?.length).to.equal(1);
      expect(parseFloat(project.locations?.[0].lat ?? '0')).to.equal(5);
      expect(parseFloat(project.locations?.[0].lng ?? '0')).to.equal(4);
    });

    it('Should update an existing location', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({location: {lat: 10, lng: 14}})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);

      const project = await projectRepository.findById(projectId, {include: ['locations']});
      expect(project.locations?.length).to.equal(1);
      expect(parseFloat(project.locations?.[0].lat ?? '0')).to.equal(10);
      expect(parseFloat(project.locations?.[0].lng ?? '0')).to.equal(14);
    });

    it('Should throw 422 for location without longitude', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({location: {lat: 5}})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for location without latitude', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({location: {lng: 5}})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for location with latitude under -90', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({location: {lat: -91, lng: 5}})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for location with latitude over 90', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({location: {lat: 91, lng: 5}})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for location with longitude under -180', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({location: {lat: 6, lng: -181}})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for location with longitude over 180', async () => {
      await client
        .patch(routes.projets + projectId)
        .send({location: {lat: 6, lng: 181}})
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });
  });

  describe(`Route POST ${routes.projets}{id}/audit`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .post(routes.projets + projectId + '/audit')
        .field('auditData', JSON.stringify(newTestAudit))
        .attach('auditImage', fakeFilePath)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .post(routes.projets + projectId + '/audit')
        .field('auditData', JSON.stringify(newTestAudit))
        .attach('auditImage', fakeFilePath)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned projects found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .post(routes.projets + projectId + '/audit')
        .field('auditData', JSON.stringify(newTestAudit))
        .attach('auditImage', fakeFilePath)
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid project id', async () => {
      await client
        .post(routes.projets + 'invalid-project-id/audit')
        .field('auditData', JSON.stringify(newTestAudit))
        .attach('auditImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing project id', async () => {
      await client
        .post(routes.projets + 'afb5ec4a-644d-4825-3333-622f4f120eed/audit')
        .field('auditData', JSON.stringify(newTestAudit))
        .attach('auditImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 422 for empty data', async () => {
      await client
        .post(routes.projets + projectId + '/audit')
        .attach('auditImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for empty file', async () => {
      await client
        .post(routes.projets + projectId + '/audit')
        .field('auditData', JSON.stringify(newTestAudit))
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 400 for wrong file name', async () => {
      await client
        .post(routes.projets + projectId + '/audit')
        .field('auditData', JSON.stringify(newTestAudit))
        .attach('auditImages', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 400 with more than one file', async () => {
      await client
        .post(routes.projets + projectId + '/audit')
        .field('auditData', JSON.stringify(newTestAudit))
        .attach('auditImage', fakeFilePath)
        .attach('auditImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 422 without link', async () => {
      await client
        .post(routes.projets + projectId + '/audit')
        .field('auditData', JSON.stringify({}))
        .attach('auditImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should throw 422 for more 255 characters link', async () => {
      await client
        .post(routes.projets + projectId + '/audit')
        .field('auditData', JSON.stringify({link: 'r'.repeat(256)}))
        .attach('auditImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(422);
    });

    it('Should sucessfully create a new audit', async () => {
      await client
        .post(routes.projets + projectId + '/audit')
        .field('auditData', JSON.stringify(newTestAudit))
        .attach('auditImage', fakeFilePath)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(200);

      const project = await projectRepository.findById(projectId, {include: ['audits']});
      expect(project.audits).to.have.length(1);
      expect(project.audits![0].link).to.equal(newTestAudit.link);
      previuosAuditCreatedId = project.audits![0].id;
    });
  });

  describe(`Route DELETE ${routes.audits}{id}`, () => {
    before(async () => {
      if (!previuosAuditCreatedId) {
        throw new Error('Previous audit creation id not found');
      }
    });

    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .del(routes.audits + previuosAuditCreatedId)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .del(routes.audits + previuosAuditCreatedId)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned audits found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .del(routes.audits + previuosAuditCreatedId)
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid audit id', async () => {
      await client
        .del(routes.audits + 'invalid-audit-id')
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing audit id', async () => {
      await client
        .del(routes.audits + 'afb5ec4a-644d-4825-3333-622f4f120eed/audit')
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should successfully delete an audit', async () => {
      await client
        .del(routes.audits + previuosAuditCreatedId)
        .auth(userWithProjectsToken, {type: 'bearer'})
        .expect(204);
    });
  });

  ['headerImage', 'newsImage', 'salesImage', 'paper'].forEach(suffix => {
    describe(`Route POST ${routes.projets}{id}/${suffix}`, () => {
      it('Should throw 401 for unauthorized requests', async () => {
        await client
          .post(routes.projets + projectId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .expect(401);
      });

      it('Should throw 403 for normal users', async () => {
        await client
          .post(routes.projets + projectId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .auth(userToken, {type: 'bearer'})
          .expect(403);
      });

      it('Should throw 404 for no owned projects found', async () => {
        const token = await login(client, userWithoutProjects)

        await client
          .post(routes.projets + projectId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .auth(token, {type: 'bearer'})
          .expect(404);
      });

      it('Should throw 400 for invalid project id', async () => {
        await client
          .post(routes.projets + 'invalid-project-id/' + suffix)
          .attach(suffix, fakeFilePath)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(400);
      });

      it('Should throw 404 for no existing project id', async () => {
        await client
          .post(routes.projets + 'afb5ec4a-644d-4825-3333-622f4f120eed/' + suffix)
          .attach(suffix, fakeFilePath)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(404);
      });

      it('Should throw 400 for wrong file name', async () => {
        await client
          .post(routes.projets + projectId + '/' + suffix)
          .attach(suffix + 's', fakeFilePath)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(400);
      });

      it('Should throw 400 with more than one file', async () => {
        await client
          .post(routes.projets + projectId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .attach(suffix, fakeFilePath)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(400);
      });

      it('Should sucessfully save the file', async () => {
        await client
          .post(routes.projets + projectId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(resp => {
            expect(resp.status).ok();
          });

        const project = await projectRepository.findById(projectId, {
          include: [
            {relation: 'projectFileStorages', scope: {where: {tag: suffix}}}
          ]
        });
        expect(project.projectFileStorages).to.have.length(1);
      });

      it('Should sucessfully replace the file', async () => {
        await client
          .post(routes.projets + projectId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(resp => {
            expect(resp.status).ok();
          });

        const project = await projectRepository.findById(projectId, {
          include: [
            {relation: 'projectFileStorages', scope: {where: {tag: suffix}}}
          ]
        });
        expect(project.projectFileStorages).to.have.length(1);
      });
    });

    describe(`Route DELETE ${routes.projets}{id}/${suffix}`, () => {
      it('Should throw 401 for unauthorized requests', async () => {
        await client
          .del(routes.projets + projectId + '/' + suffix)
          .expect(401);
      });

      it('Should throw 403 for normal users', async () => {
        await client
          .del(routes.projets + projectId + '/' + suffix)
          .auth(userToken, {type: 'bearer'})
          .expect(403);
      });

      it('Should throw 404 for no owned projects found', async () => {
        const token = await login(client, userWithoutProjects)

        await client
          .del(routes.projets + projectId + '/' + suffix)
          .auth(token, {type: 'bearer'})
          .expect(404);
      });

      it('Should throw 400 for invalid project id', async () => {
        await client
          .del(routes.projets + 'invalid-project-id/' + suffix)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(400);
      });

      it('Should throw 404 for no existing project id', async () => {
        await client
          .del(routes.projets + 'afb5ec4a-644d-4825-3333-622f4f120eed/' + suffix)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(404);
      });

      it('Should sucessfully delete the project file', async () => {
        await client
          .del(routes.projets + projectId + '/' + suffix)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(204);
      });

      it('Should throw 404 for non-existing project file', async () => {
        await client
          .del(routes.projets + projectId + '/' + suffix)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(404);
      });
    });
  });

  ['addDocuments'].forEach(suffix => {
    const createdFileIds: string[] = [];

    describe(`Route POST ${routes.projets}{id}/${suffix}`, () => {
      it('Should throw 401 for unauthorized requests', async () => {
        await client
          .post(routes.projets + projectId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .field({description: 'plain document'})
          .expect(401);
      });

      it('Should throw 403 for normal users', async () => {
        await client
          .post(routes.projets + projectId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .field({description: 'plain document'})
          .auth(userToken, {type: 'bearer'})
          .expect(403);
      });

      it('Should throw 404 for no owned projects found', async () => {
        const token = await login(client, userWithoutProjects)

        await client
          .post(routes.projets + projectId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .field({description: 'plain document'})
          .auth(token, {type: 'bearer'})
          .expect(404);
      });

      it('Should throw 400 for invalid project id', async () => {
        await client
          .post(routes.projets + 'invalid-project-id/' + suffix)
          .attach(suffix, fakeFilePath)
          .field({description: 'plain document'})
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(400);
      });

      it('Should throw 404 for no existing project id', async () => {
        await client
          .post(routes.projets + 'afb5ec4a-644d-4825-3333-622f4f120eed/' + suffix)
          .attach(suffix, fakeFilePath)
          .field({description: 'plain document'})
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(404);
      });

      it('Should throw 400 for wrong file name', async () => {
        await client
          .post(routes.projets + projectId + '/' + suffix)
          .attach(suffix + 's', fakeFilePath)
          .field({description: 'plain document'})
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(400);
      });

      it('Should throw 400 with more than one file', async () => {
        await client
          .post(routes.projets + projectId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .attach(suffix, fakeFilePath)
          .field({description: 'plain document'})
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(400);
      });

      it('Should throw 422 for request without description', async () => {
        await client
          .post(routes.projets + projectId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(422);
      });

      it('Should throw 422 for description with more 64 characters', async () => {
        await client
          .post(routes.projets + projectId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .field({description: 'p'.repeat(65)})
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(422);
      });

      it('Should sucessfully save the file', async () => {
        await client
          .post(routes.projets + projectId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .field({description: 'plain document'})
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(200);

        const project = await projectRepository.findById(projectId, {
          include: [
            {relation: 'projectFileStorages', scope: {where: {tag: suffix}}}
          ]
        });
        expect(project.projectFileStorages).to.have.length(1);
      });

      it('Should sucessfully upload a new file', async () => {
        await client
          .post(routes.projets + projectId + '/' + suffix)
          .attach(suffix, fakeFilePath)
          .field({description: 'plain document 2'})
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(200);

        const project = await projectRepository.findById(projectId, {
          include: [
            {relation: 'projectFileStorages', scope: {where: {tag: suffix}}}
          ]
        });
        expect(project.projectFileStorages).to.have.length(2);
        createdFileIds.push(...project.projectFileStorages.map(i => i.id));
      });
    });

    describe(`Route DELETE ${routes.projets}{id}/${suffix}/{fileId}`, () => {
      before(() => {
        if (createdFileIds.length <= 0) {
          throw new Error('No file ids created for deletion');
        }
      });

      it('Should throw 401 for unauthorized requests', async () => {
        await client
          .del(`${routes.projets}${projectId}/${suffix}/${createdFileIds[0]}`)
          .expect(401);
      });

      it('Should throw 403 for normal users', async () => {
        await client
          .del(`${routes.projets}${projectId}/${suffix}/${createdFileIds[0]}`)
          .auth(userToken, {type: 'bearer'})
          .expect(403);
      });

      it('Should throw 404 for no owned projects found', async () => {
        const token = await login(client, userWithoutProjects)

        await client
          .del(`${routes.projets}${projectId}/${suffix}/${createdFileIds[0]}`)
          .auth(token, {type: 'bearer'})
          .expect(404);
      });

      it('Should throw 400 for invalid project id', async () => {
        await client
          .del(`${routes.projets}invalid-project-id/${suffix}/${createdFileIds[0]}`)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(400);
      });

      it('Should throw 404 for no existing project id', async () => {
        await client
          .del(`${routes.projets}afb5ec4a-644d-4825-3333-622f4f120eed/${suffix}/${createdFileIds[0]}`)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(404);
      });

      it('Should throw 400 for invalid file id', async () => {
        await client
          .del(`${routes.projets}${projectId}/${suffix}/invalid-file-id`)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(400);
      });

      it('Should throw 404 for no existing file id', async () => {
        await client
          .del(`${routes.projets}${projectId}/${suffix}/afb5ec4a-644d-4825-3333-622f4f120eed`)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(404);
      });

      it('Should throw 404 for no project owned file id', async () => {
        await client
          .del(`${routes.projets}${projectId}/${suffix}/${noOwnedProjectFile}`)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(404);
      });

      it('Should sucessfully delete the project file', async () => {
        await client
          .del(`${routes.projets}${projectId}/${suffix}/${createdFileIds[0]}`)
          .auth(userWithProjectsToken, {type: 'bearer'})
          .expect(204);

        const exists = await projectFileStorageRepository.exists(createdFileIds[0]);
        expect(exists).be.false();
      });
    });
  })

  describe(`Route PATCH ${routes.projets}{id}/publish`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .patch(routes.projets + fullEmptyprojectId + '/publish')
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .patch(routes.projets + fullEmptyprojectId + '/publish')
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 404 for no owned projects found', async () => {
      const token = await login(client, userWithoutProjects)

      await client
        .patch(routes.projets + fullEmptyprojectId + '/publish')
        .auth(token, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 400 for invalid project id', async () => {
      await client
        .patch(routes.projets + 'invalid-project-id/publish')
        .auth(userWithFullProjectsToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing project id', async () => {
      await client
        .patch(routes.projets + 'afb5ec4a-644d-4825-3333-622f4f120eed/publish')
        .auth(userWithFullProjectsToken, {type: 'bearer'})
        .expect(404);
    });

    describe('For validation error messages', () => {
      let errorMessages: string[] = [];

      before(async () => {
        await client
          .patch(routes.projets + fullEmptyprojectId + '/publish')
          .auth(userWithFullProjectsToken, {type: 'bearer'})
          .expect(422)
          .expect(resp => {
            expect(resp.body).to.be.Array();
            errorMessages = resp.body.map((error: {message: string}) => error.message);
          });
      });

      [
        'headerTitle',
        'headerSubtitle',
        'descrTitle',
        'descrSubtitle',
        'descrVideoLink',
        'newsSubtitle',
        'colorPaletteId',
        'tags',
        'fontId',
        'recoveryWallet',
        'locations',
        'projectFileStorages',
      ].forEach(field => {
        it('Should throw valid error message for project without ' + field, async () => {
          expect(errorMessages.includes(fullProjectSchema(false).errorMessage.properties[field])).to.be.true();
        });
      });

      [
        'name',
        'description',
        'teamDescription',
        'channels',
        'locations',
        'teamMembers',
        'companyFileStorages'
      ].forEach(field => {
        it('Should throw valid error message for project company without ' + field, async () => {
          expect(errorMessages.includes(fullProjectSchema(false).properties.company.errorMessage.properties[field])).to.be.true();
        });
      });

      [
        'paymentDateRange',
        'minFundraisingGoal',
        'fundraisingGoal',
        'warranty',
        'startDate',
        'endDate',
        'milestones',
        'payments',
      ].forEach(field => {
        it('Should throw valid error message for project compaign without ' + field, async () => {
          expect(errorMessages.includes(fullProjectSchema(false).properties.campaigns.items.errorMessage.properties[field])).to.be.true();
        });
      });

      [
        'name',
        'ticker',
        'supply',
        'price',
      ].forEach(field => {
        it('Should throw valid error message for project token without ' + field, async () => {
          expect(errorMessages.includes(fullProjectSchema(false).properties.tokens.items.properties[field].errorMessage)).to.be.true();
        });
      });
    });

    describe('For project Publish', () => {
      beforeEach(async () => {
        const project = await projectRepository.findById(fullProjectId, {
          include: ['campaigns']
        });

        if (project.campaigns) {
          for (const campaign of project.campaigns) {
            campaign.startDate = moment().add(1, 'days').toDate();
            campaign.endDate = moment().add(1, 'years').toDate();
            await campaignRepository.save(campaign);

            await paymentRepository.updateAll({
              paymentDate: moment(campaign.endDate).add(1, 'months').toDate()
            }, {
              campaignId: campaign.id
            });
          }
        }

        await projectRepository.updateById(project.id, {
          state: ProjectState.DRAFT
        });

        await paymentRepository.updateById('6b7119e0-fea8-4b2d-8a45-140652fd7ad6', {
          ratio: 20
        })
      });

      it('Should throw 422 with campaign start date before today', async () => {
        const project = await projectRepository.findById(fullProjectId, {
          include: ['campaigns']
        });
        if (!project.campaigns || project.campaigns.length === 0) {
          throw new Error('Project does not have any campaigns');
        }
        const campaign = project.campaigns[0];
        const oneDayBefore = new Date();
        oneDayBefore.setDate(oneDayBefore.getDate() - 1);
        campaign.startDate = oneDayBefore;
        await campaignRepository.save(campaign);

        await client
          .patch(routes.projets + fullProjectId + '/publish')
          .auth(userWithFullProjectsToken, {type: 'bearer'})
          .expect(422);
      });

      it('Should throw 422 with campaign end date after first payment', async () => {
        const project = await projectRepository.findById(fullProjectId, {
          include: ['campaigns']
        });
        if (!project.campaigns || project.campaigns.length === 0) {
          throw new Error('Project does not have any campaigns');
        }
        const campaign = project.campaigns[0];
        campaign.endDate = moment().add(3, 'years').toDate();
        await campaignRepository.save(campaign);

        await client
          .patch(routes.projets + fullProjectId + '/publish')
          .auth(userWithFullProjectsToken, {type: 'bearer'})
          .expect(422);
      });

      it('Should throw 422 with total payments ratio higher than 100', async () => {
        await paymentRepository.updateById('6b7119e0-fea8-4b2d-8a45-140652fd7ad6', {
          ratio: 21
        })

        await client
          .patch(routes.projets + fullProjectId + '/publish')
          .auth(userWithFullProjectsToken, {type: 'bearer'})
          .expect(422);
      });

      it('Should request project post with admin user', async () => {
        await client
          .patch(routes.projets + fullProjectId + '/publish')
          .auth(userWithFullProjectsToken, {type: 'bearer'})
          .expect(204);

        const project = await projectRepository.findById(fullProjectId);
        expect(project.state).to.equal(ProjectState.IN_POST_REQUEST);
        expect(project.contractAddress).to.be.null();
      });

      it('Should publish project with superadmin user', async () => {
        await client
          .patch(routes.projets + fullProjectId + '/publish')
          .auth(superToken, {type: 'bearer'})
          .expect(204);

        const project = await projectRepository.findById(fullProjectId, {
          include: ['campaigns']
        });
        expect(project.state).to.equal(ProjectState.ACTIVE);
        expect(project.contractAddress).to.not.be.null();
        expect(project.campaigns).to.have.length(1);
        expect(project.campaigns![0].contractAddress).to.not.be.null();
      });
    });
  });

  describe(`Route DELETE ${routes.testProjects}{id}`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .del(routes.testProjects + fullEmptyprojectId)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .del(routes.testProjects + fullEmptyprojectId)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 400 for invalid project id', async () => {
      await client
        .del(routes.testProjects + 'invalid-project-id')
        .auth(superToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing project id', async () => {
      await client
        .del(routes.testProjects + 'afb5ec4a-644d-4825-3333-622f4f120eed')
        .auth(superToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should successfully delete an full project', async () => {
      await client
        .del(routes.testProjects + fullEmptyprojectId)
        .auth(superToken, {type: 'bearer'})
        .expect(204);

      const existsProject = await projectRepository.exists(fullEmptyprojectId);
      expect(existsProject).to.be.false();
    });
  });

  describe(`Route DELETE ${routes.projets}{id}`, () => {
    it('Should throw 401 for unauthorized requests', async () => {
      await client
        .del(routes.projets + fullProjectId)
        .expect(401);
    });

    it('Should throw 403 for normal users', async () => {
      await client
        .del(routes.projets + fullProjectId)
        .auth(userToken, {type: 'bearer'})
        .expect(403);
    });

    it('Should throw 400 for invalid project id', async () => {
      await client
        .del(routes.projets + 'invalid-project-id')
        .auth(superToken, {type: 'bearer'})
        .expect(400);
    });

    it('Should throw 404 for no existing project id', async () => {
      await client
        .del(routes.projets + 'afb5ec4a-644d-4825-3333-622f4f120eed')
        .auth(superToken, {type: 'bearer'})
        .expect(404);
    });

    it('Should throw 409 for active projects', async () => {
      await projectRepository.updateById(fullProjectId, {
        state: ProjectState.ACTIVE
      });

      await client
        .del(routes.projets + fullProjectId)
        .auth(superToken, {type: 'bearer'})
        .expect(409);
    });

    describe(`Test project deletion`, () => {
      beforeEach(async () => {
        await unloadEmptyProjectsFromJson();
        await unloadFileStoragesFromJson();
        await unloadUsersFromJson();

        await loadFileStoragesFromJson();
        await loadUsersFromJson();
        await loadEmptyProjectsFromJson();
      });

      it('Should successfully delete a draft project', async () => {
        await projectRepository.updateById(fullProjectId, {
          state: ProjectState.DRAFT
        });
        await client
          .del(routes.projets + fullProjectId)
          .auth(superToken, {type: 'bearer'})
          .expect(204);

        const existsProject = await projectRepository.exists(fullProjectId);
        expect(existsProject).to.be.false();
      });

      it('Should successfully delete an in-post-request project', async () => {
        await projectRepository.updateById(fullProjectId, {
          state: ProjectState.IN_POST_REQUEST
        });
        await client
          .del(routes.projets + fullProjectId)
          .auth(superToken, {type: 'bearer'})
          .expect(204);

        const existsProject = await projectRepository.exists(fullProjectId);
        expect(existsProject).to.be.false();
      });
    })
  });
});
