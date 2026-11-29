import {expect, sinon} from '@loopback/testlab';
import {SolanaCampaign} from '../../../models';
import {SolanaCampaignRepository, SolanaProjectRepository} from '../../../repositories';
import {CampaignTemplateService, SolanaCampaignService, SolanaPdaService} from '../../../services';

describe('SolanaCampaignService (unit)', () => {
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

  function createMockTxService() {
    return {
      logStateTransition: sinon.stub().resolves(),
    };
  }

  function createMockServices() {
    const pdaService = new SolanaPdaService();
    const campaignRepository = {
      findOne: sinon.stub(),
      create: sinon.stub(),
      find: sinon.stub(),
      updateById: sinon.stub(),
    } as unknown as SolanaCampaignRepository;

    const projectRepository = {
      findOne: sinon.stub(),
    } as unknown as SolanaProjectRepository;

    const templateService = {
      getLatest: sinon.stub(),
    } as unknown as CampaignTemplateService;

    const service = new SolanaCampaignService(
      campaignRepository,
      projectRepository,
      templateService,
      pdaService,
      createMockPermissionService() as any,
      createMockTxService() as any,
    );
    return {service, campaignRepository, projectRepository, templateService, pdaService};
  }

  const validInput = {
    projectId: 'proj-abc-123',
    templateId: 'equity_campaign',
    name: 'Cattle Token Equity Round',
    description: 'First equity round for Cattle Token',
    fundingGoal: 1_000_000,
    minFundingGoal: 500_000,
    startDate: new Date('2026-08-01'),
    endDate: new Date('2026-12-31'),
    authority: 'wallet-abc-123',
    platformId: 'cattle-token-platform',
    metadata: {terms: 'Standard equity terms'},
  };

  describe('create', () => {
    it('creates a campaign with deterministic PDAs when input is valid', async () => {
      const {service, campaignRepository, projectRepository, templateService, pdaService} = createMockServices();

      // Project exists
      (projectRepository.findOne as sinon.SinonStub).resolves({
        projectId: 'proj-abc-123',
        name: 'Test Project',
      });

      // Template exists and is active
      (templateService.getLatest as sinon.SinonStub).resolves({
        templateId: 'equity_campaign',
        version: 1,
        status: 'active',
      });

      // No existing campaign
      (campaignRepository.findOne as sinon.SinonStub).resolves(null);

      const expectedCampaignId = pdaService.deriveDeterministicId(
        'solana-campaign',
        ['proj-abc-123', 'Cattle Token Equity Round', 'wallet-abc-123'],
      );
      const expectedCampaignPda = pdaService.deriveCampaignPda(
        'proj-abc-123',
        expectedCampaignId,
      );
      const expectedVaultPda = pdaService.deriveDeterministicId(
        'campaign-vault',
        [expectedCampaignId, 'vault'],
      );

      const createdCampaign = {
        id: 'camp-1',
        campaignId: expectedCampaignId,
        projectId: 'proj-abc-123',
        templateId: 'equity_campaign',
        name: 'Cattle Token Equity Round',
        description: 'First equity round for Cattle Token',
        fundingGoal: 1_000_000,
        minFundingGoal: 500_000,
        startDate: new Date('2026-08-01'),
        endDate: new Date('2026-12-31'),
        state: 'draft',
        campaignPda: expectedCampaignPda,
        vaultPda: expectedVaultPda,
        authority: 'wallet-abc-123',
        platformId: 'cattle-token-platform',
        metadata: {terms: 'Standard equity terms'},
        createdAt: new Date(),
        updatedAt: new Date(),
      } as SolanaCampaign;

      (campaignRepository.create as sinon.SinonStub).resolves(createdCampaign);

      const result = await service.create(validInput);

      expect(result.campaignId).to.equal(expectedCampaignId);
      expect(result.campaignPda).to.equal(expectedCampaignPda);
      expect(result.vaultPda).to.equal(expectedVaultPda);
      expect(result.state).to.equal('draft');
      expect(result.projectId).to.equal('proj-abc-123');
      expect(result.templateId).to.equal('equity_campaign');
      expect((campaignRepository.create as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('rejects creation when project does not exist', async () => {
      const {service, projectRepository} = createMockServices();

      (projectRepository.findOne as sinon.SinonStub).resolves(null);

      await expect(
        service.create(validInput),
      ).to.be.rejectedWith(/project.*not found/i);
    });

    it('rejects creation when template does not exist', async () => {
      const {service, projectRepository, templateService} = createMockServices();

      (projectRepository.findOne as sinon.SinonStub).resolves({
        projectId: 'proj-abc-123',
      });
      (templateService.getLatest as sinon.SinonStub).resolves(null);

      await expect(
        service.create(validInput),
      ).to.be.rejectedWith(/template.*not found/i);
    });

    it('rejects creation when template is not active', async () => {
      const {service, projectRepository, templateService} = createMockServices();

      (projectRepository.findOne as sinon.SinonStub).resolves({
        projectId: 'proj-abc-123',
      });
      (templateService.getLatest as sinon.SinonStub).resolves({
        templateId: 'equity_campaign',
        status: 'deprecated',
      });

      await expect(
        service.create(validInput),
      ).to.be.rejectedWith(/not active/i);
    });

    // create() is idempotent: if the campaign already exists (and its on-chain
    // tx was recorded) it returns the existing record instead of failing.
    it('returns the existing campaign when it already exists (idempotent)', async () => {
      const {service, projectRepository, templateService, campaignRepository} = createMockServices();

      (projectRepository.findOne as sinon.SinonStub).resolves({
        projectId: 'proj-abc-123',
      });
      (templateService.getLatest as sinon.SinonStub).resolves({
        templateId: 'equity_campaign',
        status: 'active',
      });
      const existing = {
        campaignId: 'existing-cid',
        metadata: {onChainTx: 'existing-signature'},
      } as unknown as SolanaCampaign;
      (campaignRepository.findOne as sinon.SinonStub).resolves(existing);

      const result = await service.create(validInput);

      expect(result).to.equal(existing);
      expect((campaignRepository.create as sinon.SinonStub).called).to.equal(false);
    });

    it('rejects empty name', async () => {
      const {service, projectRepository, templateService} = createMockServices();

      (projectRepository.findOne as sinon.SinonStub).resolves({
        projectId: 'proj-abc-123',
      });
      (templateService.getLatest as sinon.SinonStub).resolves({
        templateId: 'equity_campaign',
        status: 'active',
      });

      await expect(
        service.create({...validInput, name: ''}),
      ).to.be.rejectedWith(/name is required/);
    });

    it('rejects short name', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, name: 'AB'}),
      ).to.be.rejectedWith(/at least 3 characters/);
    });

    it('rejects non-positive funding goal', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, fundingGoal: 0}),
      ).to.be.rejectedWith(/positive number/);
    });

    it('rejects non-integer funding goal', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, fundingGoal: 100.5}),
      ).to.be.rejectedWith(/integer/);
    });

    it('rejects end date before start date', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({
          ...validInput,
          startDate: new Date('2026-12-31'),
          endDate: new Date('2026-01-01'),
        }),
      ).to.be.rejectedWith(/after start date/i);
    });

    it('rejects empty authority', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, authority: ''}),
      ).to.be.rejectedWith(/required/);
    });

    it('rejects empty platformId', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, platformId: ''}),
      ).to.be.rejectedWith(/required/);
    });
  });

  describe('getByCampaignId', () => {
    it('returns campaign when found', async () => {
      const {service, campaignRepository} = createMockServices();
      const campaign = {
        campaignId: 'test-cid',
        name: 'Test Campaign',
      } as SolanaCampaign;

      (campaignRepository.findOne as sinon.SinonStub).resolves(campaign);

      const result = await service.getByCampaignId('test-cid');

      expect(result).to.not.be.null();
      expect(result!.campaignId).to.equal('test-cid');
    });

    it('returns null when not found', async () => {
      const {service, campaignRepository} = createMockServices();

      (campaignRepository.findOne as sinon.SinonStub).resolves(null);

      const result = await service.getByCampaignId('nonexistent');

      expect(result).to.be.null();
    });

    it('rejects empty campaignId', async () => {
      const {service} = createMockServices();

      await expect(
        service.getByCampaignId(''),
      ).to.be.rejectedWith(/required/);
    });
  });

  describe('findByProjectId', () => {
    it('returns campaigns for a given project', async () => {
      const {service, campaignRepository} = createMockServices();
      const campaigns = [
        {campaignId: 'c1', projectId: 'proj-1'} as SolanaCampaign,
        {campaignId: 'c2', projectId: 'proj-1'} as SolanaCampaign,
      ];

      (campaignRepository.find as sinon.SinonStub).resolves(campaigns);

      const result = await service.findByProjectId('proj-1');

      expect(result.length).to.equal(2);
      expect(result.every(c => c.projectId === 'proj-1')).to.equal(true);
    });

    it('rejects empty projectId', async () => {
      const {service} = createMockServices();

      await expect(
        service.findByProjectId(''),
      ).to.be.rejectedWith(/required/);
    });
  });

  describe('findAll', () => {
    it('returns all campaigns ordered by creation date', async () => {
      const {service, campaignRepository} = createMockServices();
      const campaigns = [
        {campaignId: 'c1'} as SolanaCampaign,
        {campaignId: 'c2'} as SolanaCampaign,
      ];

      (campaignRepository.find as sinon.SinonStub).resolves(campaigns);

      const result = await service.findAll();

      expect(result.length).to.equal(2);
      expect((campaignRepository.find as sinon.SinonStub).calledOnce).to.equal(true);
    });
  });

  describe('updateState', () => {
    it('updates state when campaign exists and transition is valid', async () => {
      const {service, campaignRepository} = createMockServices();
      // draft → active must go through /launch, so use a transition that
      // updateState still performs directly.
      const campaign = {
        id: 'camp-1',
        campaignId: 'test-cid',
        state: 'draft',
      } as SolanaCampaign;

      (campaignRepository.findOne as sinon.SinonStub).resolves(campaign);
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'cancelled');

      expect(
        (campaignRepository.updateById as sinon.SinonStub).calledWith(
          'camp-1',
          sinon.match({state: 'cancelled'}),
        ),
      ).to.equal(true);
    });

    it('rejects invalid state transition', async () => {
      const {service, campaignRepository} = createMockServices();
      const campaign = {
        id: 'camp-1',
        campaignId: 'test-cid',
        state: 'cancelled',
      } as SolanaCampaign;

      (campaignRepository.findOne as sinon.SinonStub).resolves(campaign);

      await expect(
        service.updateState('test-cid', 'active'),
      ).to.be.rejectedWith(/invalid state transition/i);
    });

    it('rejects invalid state value', async () => {
      const {service, campaignRepository} = createMockServices();
      const campaign = {
        id: 'camp-1',
        campaignId: 'test-cid',
        state: 'draft',
      } as SolanaCampaign;

      (campaignRepository.findOne as sinon.SinonStub).resolves(campaign);

      await expect(
        service.updateState('test-cid', 'invalid_state' as any),
      ).to.be.rejectedWith(/invalid state/i);
    });

    it('rejects update when campaign not found', async () => {
      const {service, campaignRepository} = createMockServices();

      (campaignRepository.findOne as sinon.SinonStub).resolves(null);

      await expect(
        service.updateState('nonexistent', 'active'),
      ).to.be.rejectedWith(/not found/);
    });
  });
});
