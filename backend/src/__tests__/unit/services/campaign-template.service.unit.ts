import {expect, sinon} from '@loopback/testlab';
import {CampaignTemplate} from '../../../models';
import {CampaignTemplateRepository} from '../../../repositories';
import {CampaignTemplateService} from '../../../services';

describe('CampaignTemplateService (unit)', () => {
  function createMockRepository(findOneStub?: sinon.SinonStub) {
    return {
      findOne: findOneStub ?? sinon.stub(),
      create: sinon.stub(),
      find: sinon.stub(),
      updateById: sinon.stub(),
    } as unknown as CampaignTemplateRepository;
  }

  function createMockPermissionService() {
    return {
      assertRole: sinon.stub(),
      assertPlatformActive: sinon.stub().resolves(),
      assertGovernanceAuthority: sinon.stub(),
      assertOperationsAuthority: sinon.stub(),
      assertTreasuryAuthority: sinon.stub(),
      assertCanOperate: sinon.stub(),
      validateWalletAddress: sinon.stub(),
      assertWalletAuthority: sinon.stub(),
    };
  }

  describe('create', () => {
    it('creates first version when template does not exist', async () => {
      const repo = createMockRepository();
      (repo.findOne as sinon.SinonStub).resolves(null);
      (repo.create as sinon.SinonStub).resolves({
        templateId: 'equity_campaign',
        version: 1,
        name: 'Equity Campaign',
        campaignType: 'equity',
        configuration: {softCapBps: 8000, hardCapBps: 10000},
        status: 'active',
      } as CampaignTemplate);

      const service = new CampaignTemplateService(repo, createMockPermissionService() as any);
      const result = await service.create({
        templateId: 'equity_campaign',
        name: 'Equity Campaign',
        campaignType: 'equity',
        configuration: {softCapBps: 8000, hardCapBps: 10000},
      });

      expect(result.version).to.equal(1);
      expect(result.templateId).to.equal('equity_campaign');
    });

    it('rejects creation when template id already exists', async () => {
      const repo = createMockRepository();
      (repo.findOne as sinon.SinonStub).resolves({
        templateId: 'equity_campaign',
        version: 1,
      } as CampaignTemplate);

      const service = new CampaignTemplateService(repo, createMockPermissionService() as any);

      await expect(
        service.create({
          templateId: 'equity_campaign',
          name: 'Equity Campaign',
          campaignType: 'equity',
          configuration: {},
        }),
      ).to.be.rejectedWith(/already exists/);
    });

    it('rejects invalid campaign type', async () => {
      const repo = createMockRepository();
      const service = new CampaignTemplateService(repo, createMockPermissionService() as any);

      await expect(
        service.create({
          templateId: 'bad_template',
          name: 'Bad',
          campaignType: 'invalid_type' as never,
          configuration: {},
        }),
      ).to.be.rejectedWith(/Invalid campaign type/);
    });
  });

  describe('createVersion', () => {
    it('increments version number', async () => {
      const repo = createMockRepository();
      (repo.findOne as sinon.SinonStub).resolves({
        templateId: 'equity_campaign',
        version: 1,
        name: 'Equity Campaign',
        campaignType: 'equity',
      } as CampaignTemplate);
      (repo.create as sinon.SinonStub).resolves({
        templateId: 'equity_campaign',
        version: 2,
        name: 'Equity Campaign',
        campaignType: 'equity',
        configuration: {softCapBps: 9000, hardCapBps: 10000},
        status: 'active',
      } as CampaignTemplate);

      const service = new CampaignTemplateService(repo, createMockPermissionService() as any);
      const result = await service.createVersion('equity_campaign', {
        configuration: {softCapBps: 9000, hardCapBps: 10000},
      });

      expect(result.version).to.equal(2);
    });

    it('rejects when template does not exist', async () => {
      const repo = createMockRepository();
      (repo.findOne as sinon.SinonStub).resolves(null);

      const service = new CampaignTemplateService(repo, createMockPermissionService() as any);

      await expect(
        service.createVersion('nonexistent', {configuration: {}}),
      ).to.be.rejectedWith(/not found/);
    });
  });

  describe('listLatest', () => {
    it('returns only the latest version per template id', async () => {
      const repo = createMockRepository();
      (repo.find as sinon.SinonStub).resolves([
        {templateId: 'equity', version: 1} as CampaignTemplate,
        {templateId: 'equity', version: 2} as CampaignTemplate,
        {templateId: 'debt', version: 1} as CampaignTemplate,
        {templateId: 'donation', version: 1} as CampaignTemplate,
      ]);

      const service = new CampaignTemplateService(repo, createMockPermissionService() as any);
      const result = await service.listLatest();

      expect(result.length).to.equal(3);
    });
  });

  describe('deprecate', () => {
    it('marks version as deprecated', async () => {
      const repo = createMockRepository();
      const template = {
        id: 't1',
        templateId: 'equity',
        version: 1,
        status: 'active',
      } as CampaignTemplate;
      (repo.findOne as sinon.SinonStub).resolves(template);
      (repo.updateById as sinon.SinonStub).resolves();

      const service = new CampaignTemplateService(repo, createMockPermissionService() as any);
      await service.deprecate('equity', 1);

      expect(
        (repo.updateById as sinon.SinonStub).calledWith(
          't1',
          sinon.match({status: 'deprecated'}),
        ),
      ).to.equal(true);
    });

    it('rejects deprecation of already deprecated version', async () => {
      const repo = createMockRepository();
      const template = {
        id: 't1',
        templateId: 'equity',
        version: 1,
        status: 'deprecated',
      } as CampaignTemplate;
      (repo.findOne as sinon.SinonStub).resolves(template);

      const service = new CampaignTemplateService(repo, createMockPermissionService() as any);

      await expect(
        service.deprecate('equity', 1),
      ).to.be.rejectedWith(/already deprecated/);
    });
  });
});
