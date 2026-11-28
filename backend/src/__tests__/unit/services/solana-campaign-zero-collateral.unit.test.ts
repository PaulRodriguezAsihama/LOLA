import {expect, sinon} from '@loopback/testlab';
import {SolanaCampaign} from '../../../models';
import {SolanaCampaignRepository, SolanaProjectRepository} from '../../../repositories';
import {CampaignTemplateService, SolanaCampaignService, SolanaPdaService} from '../../../services';
import {SolanaAnchorClientService} from '../../../solana/anchor-client.service';

describe('SolanaCampaignService — Zero-collateral meme launch (unit)', () => {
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

  function createMockAnchorClient() {
    return {
      createCampaign: sinon.stub().resolves('fake-signature'),
      connection: {
        getAccountInfo: sinon.stub().resolves({data: Buffer.alloc(1)}),
      },
    } as unknown as SolanaAnchorClientService;
  }

  function createMockServices() {
    const pdaService = new SolanaPdaService();
    const campaignRepository = {
      findOne: sinon.stub(),
      create: sinon.stub(),
      updateById: sinon.stub(),
    } as unknown as SolanaCampaignRepository;

    const projectRepository = {
      findOne: sinon.stub(),
    } as unknown as SolanaProjectRepository;

    const templateService = {
      getLatest: sinon.stub(),
    } as unknown as CampaignTemplateService;

    const anchorClient = createMockAnchorClient();

    const service = new SolanaCampaignService(
      campaignRepository,
      projectRepository,
      templateService,
      pdaService,
      createMockPermissionService() as any,
      createMockTxService() as any,
      anchorClient,
    );
    return {service, campaignRepository, projectRepository, templateService, pdaService, anchorClient};
  }

  const validInput = {
    projectId: 'proj-meme-123',
    templateId: 'meme_campaign',
    name: 'Meme Launch Zero Collateral',
    description: 'Meme campaign with zero collateral',
    fundingGoal: 1_000_000,
    minFundingGoal: 500_000,
    startDate: new Date('2026-08-01'),
    endDate: new Date('2026-12-31'),
    authority: 'wallet-meme-123',
    platformId: 'cattle-token-platform',
    metadata: {kind: 'meme-launch'},
    collateralAmount: 0,
    collateralMint: 'USDT111111111111111111111111111111111111111',
    tokenPrice: 1,
  };

  beforeEach(() => {
    sinon.restore();
  });

  describe('create — zero collateral on-chain execution', () => {
    it('proceeds to on-chain createCampaign when collateralAmount is 0 (does not skip)', async () => {
      const {service, projectRepository, templateService, campaignRepository, anchorClient} = createMockServices();

      (projectRepository.findOne as sinon.SinonStub).resolves({projectId: 'proj-meme-123'});
      (templateService.getLatest as sinon.SinonStub).resolves({
        templateId: 'meme_campaign',
        status: 'active',
      });
      (campaignRepository.findOne as sinon.SinonStub).resolves(null);
      (campaignRepository.create as sinon.SinonStub).resolves({
        campaignId: 'test-cid-meme',
        name: 'Meme Launch Zero Collateral',
        state: 'draft',
      } as SolanaCampaign);

      await service.create({...validInput});

      expect((anchorClient.createCampaign as sinon.SinonStub).calledOnce).to.equal(true);
      const call = (anchorClient.createCampaign as sinon.SinonStub).getCall(0);
      expect(call.args[10]).to.equal(0); // collateralAmount argument is 0
    });

    it('stores collateralAmount in on-chain metadata when 0', async () => {
      const {service, projectRepository, templateService, campaignRepository} = createMockServices();

      (projectRepository.findOne as sinon.SinonStub).resolves({projectId: 'proj-meme-123'});
      (templateService.getLatest as sinon.SinonStub).resolves({
        templateId: 'meme_campaign',
        status: 'active',
      });
      (campaignRepository.findOne as sinon.SinonStub).resolves(null);
      const createdCampaign = {
        id: 'camp-1',
        campaignId: 'test-cid-meme',
        name: 'Meme Launch Zero Collateral',
        state: 'draft',
        metadata: {},
      } as SolanaCampaign;
      (campaignRepository.create as sinon.SinonStub).resolves(createdCampaign);
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.create({...validInput});

      const updateCall = (campaignRepository.updateById as sinon.SinonStub).getCall(0);
      const metadata = updateCall.args[1].metadata as Record<string, unknown>;
      expect((metadata.onChainTx as Record<string, unknown>).collateralAmount).to.equal(0);
    });

    it('still skips on-chain createCampaign when collateralMint is missing', async () => {
      const {service, projectRepository, templateService, campaignRepository, anchorClient} = createMockServices();

      (projectRepository.findOne as sinon.SinonStub).resolves({projectId: 'proj-meme-123'});
      (templateService.getLatest as sinon.SinonStub).resolves({
        templateId: 'meme_campaign',
        status: 'active',
      });
      (campaignRepository.findOne as sinon.SinonStub).resolves(null);
      (campaignRepository.create as sinon.SinonStub).resolves({
        campaignId: 'test-cid-meme',
        name: 'Meme Launch Zero Collateral',
        state: 'draft',
      } as SolanaCampaign);

      await service.create({...validInput, collateralMint: undefined});

      expect((anchorClient.createCampaign as sinon.SinonStub).called).to.equal(false);
    });

    it('still skips on-chain createCampaign when collateralAmount is undefined', async () => {
      const {service, projectRepository, templateService, campaignRepository, anchorClient} = createMockServices();

      (projectRepository.findOne as sinon.SinonStub).resolves({projectId: 'proj-meme-123'});
      (templateService.getLatest as sinon.SinonStub).resolves({
        templateId: 'meme_campaign',
        status: 'active',
      });
      (campaignRepository.findOne as sinon.SinonStub).resolves(null);
      (campaignRepository.create as sinon.SinonStub).resolves({
        campaignId: 'test-cid-meme',
        name: 'Meme Launch Zero Collateral',
        state: 'draft',
      } as SolanaCampaign);

      await service.create({...validInput, collateralAmount: undefined, collateralMint: undefined});

      expect((anchorClient.createCampaign as sinon.SinonStub).called).to.equal(false);
    });
  });
});
