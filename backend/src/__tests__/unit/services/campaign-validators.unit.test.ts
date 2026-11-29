import {expect, sinon} from '@loopback/testlab';
import {SolanaCampaign} from '../../../models';
import {SolanaCampaignRepository, SolanaProjectRepository} from '../../../repositories';
import {CampaignTemplateService, SolanaCampaignService, SolanaPdaService} from '../../../services';
import {SOLANA_CAMPAIGN_STATES, SolanaCampaignState} from '../../../models/solana-campaign.model';

describe('SolanaCampaignService — Validators & State Transitions (unit)', () => {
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

  describe('create — Input Validation', () => {
    it('rejects name shorter than 3 characters', async () => {
      const {service, projectRepository, templateService} = createMockServices();

      (projectRepository.findOne as sinon.SinonStub).resolves({projectId: 'proj-abc-123'});
      (templateService.getLatest as sinon.SinonStub).resolves({
        templateId: 'equity_campaign',
        status: 'active',
      });

      await expect(
        service.create({...validInput, name: 'AB'}),
      ).to.be.rejectedWith(/at least 3 characters/i);
    });

    it('rejects empty name', async () => {
      const {service, projectRepository, templateService} = createMockServices();

      (projectRepository.findOne as sinon.SinonStub).resolves({projectId: 'proj-abc-123'});
      (templateService.getLatest as sinon.SinonStub).resolves({
        templateId: 'equity_campaign',
        status: 'active',
      });

      await expect(
        service.create({...validInput, name: ''}),
      ).to.be.rejectedWith(/required/i);
    });

    it('rejects whitespace-only name', async () => {
      const {service, projectRepository, templateService} = createMockServices();

      (projectRepository.findOne as sinon.SinonStub).resolves({projectId: 'proj-abc-123'});
      (templateService.getLatest as sinon.SinonStub).resolves({
        templateId: 'equity_campaign',
        status: 'active',
      });

      await expect(
        service.create({...validInput, name: '   '}),
      ).to.be.rejectedWith(/required/i);
    });

    it('rejects name longer than 255 characters', async () => {
      const {service, projectRepository, templateService} = createMockServices();

      (projectRepository.findOne as sinon.SinonStub).resolves({projectId: 'proj-abc-123'});
      (templateService.getLatest as sinon.SinonStub).resolves({
        templateId: 'equity_campaign',
        status: 'active',
      });

      await expect(
        service.create({...validInput, name: 'x'.repeat(256)}),
      ).to.be.rejectedWith(/not exceed 255/i);
    });

    it('accepts name of exactly 255 characters', async () => {
      const {service, projectRepository, templateService, campaignRepository, pdaService} = createMockServices();

      (projectRepository.findOne as sinon.SinonStub).resolves({projectId: 'proj-abc-123'});
      (templateService.getLatest as sinon.SinonStub).resolves({
        templateId: 'equity_campaign',
        status: 'active',
      });
      (campaignRepository.findOne as sinon.SinonStub).resolves(null);
      (campaignRepository.create as sinon.SinonStub).resolves({
        campaignId: 'test-cid',
        name: 'x'.repeat(255),
        state: 'draft',
      } as SolanaCampaign);

      const result = await service.create({...validInput, name: 'x'.repeat(255)});
      expect(result.name).to.equal('x'.repeat(255));
    });

    it('rejects non-positive funding goal', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, fundingGoal: 0}),
      ).to.be.rejectedWith(/positive number/i);
    });

    it('rejects negative funding goal', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, fundingGoal: -1}),
      ).to.be.rejectedWith(/positive number/i);
    });

    it('rejects non-integer funding goal', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, fundingGoal: 100.5}),
      ).to.be.rejectedWith(/integer/i);
    });

    it('rejects null funding goal', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, fundingGoal: null as any}),
      ).to.be.rejectedWith(/positive number/i);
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

    it('rejects end date equal to start date', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({
          ...validInput,
          startDate: new Date('2026-01-01'),
          endDate: new Date('2026-01-01'),
        }),
      ).to.be.rejectedWith(/after start date/i);
    });

    it('rejects invalid start date', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({
          ...validInput,
          startDate: new Date('invalid'),
        }),
      ).to.be.rejectedWith(/not a valid date/i);
    });

    it('rejects invalid end date', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({
          ...validInput,
          endDate: new Date('invalid'),
        }),
      ).to.be.rejectedWith(/not a valid date/i);
    });

    it('rejects empty authority', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, authority: ''}),
      ).to.be.rejectedWith(/Authority wallet address is required/i);
    });

    it('rejects empty platformId', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, platformId: ''}),
      ).to.be.rejectedWith(/Platform ID is required/i);
    });

    it('rejects undefined name', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, name: undefined as any}),
      ).to.be.rejectedWith(/required/i);
    });
  });

  describe('Campaign State Transition Matrix', () => {
    /**
     * Mirrors the on-chain CampaignState transitions from:
     *   backend/src/services/solana-campaign.service.ts:273-289
     *   programs/cattle_platform/src/state.rs (CampaignState enum)
     *
     * draft → [collateral_pending, active, cancelled]
     * collateral_pending → [active, cancelled]
     * active → [partial_success, success, failed, cancelled]
     * partial_success → [success, settlement_pending, failed, cancelled]
     * success → [settlement_pending, failed, cancelled]
     * settlement_pending → [settled, failed]
     * settled → [] (terminal)
     * failed → [cancelled]
     * cancelled → [] (terminal)
     */

    function makeCampaign(state: string) {
      return {
        id: 'camp-1',
        campaignId: 'test-cid',
        state,
      } as SolanaCampaign;
    }

    // draft → collateral_pending / active are valid transitions, but they must go
    // through POST /solana-campaigns/{id}/launch (collateral + on-chain activation).
    it('blocks direct draft → collateral_pending (must use /launch)', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('draft'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await expect(
        service.updateState('test-cid', 'collateral_pending'),
      ).to.be.rejectedWith(/launch/i);
      expect((campaignRepository.updateById as sinon.SinonStub).called).to.equal(false);
    });

    it('blocks direct draft → active (must use /launch)', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('draft'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await expect(
        service.updateState('test-cid', 'active'),
      ).to.be.rejectedWith(/launch/i);
      expect((campaignRepository.updateById as sinon.SinonStub).called).to.equal(false);
    });

    it('allows draft → cancelled', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('draft'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'cancelled');
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('rejects draft → settled (invalid transition)', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('draft'));

      await expect(service.updateState('test-cid', 'settled'))
        .to.be.rejectedWith(/invalid state transition/i);
    });

    it('rejects draft → success (invalid transition through active gate)', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('draft'));

      await expect(service.updateState('test-cid', 'success'))
        .to.be.rejectedWith(/invalid state transition/i);
    });

    it('allows active → partial_success', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('active'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'partial_success');
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('allows active → success', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('active'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'success');
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('allows active → failed', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('active'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'failed');
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('allows active → cancelled', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('active'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'cancelled');
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('rejects active → draft (invalid transition)', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('active'));

      await expect(service.updateState('test-cid', 'draft'))
        .to.be.rejectedWith(/invalid state transition/i);
    });

    it('rejects active → collateral_pending (invalid transition)', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('active'));

      await expect(service.updateState('test-cid', 'collateral_pending'))
        .to.be.rejectedWith(/invalid state transition/i);
    });

    it('allows partial_success → success', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('partial_success'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'success');
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('allows partial_success → settlement_pending', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('partial_success'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'settlement_pending');
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('allows partial_success → failed', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('partial_success'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'failed');
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('allows partial_success → cancelled', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('partial_success'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'cancelled');
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('allows success → settlement_pending', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('success'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'settlement_pending');
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('allows success → failed', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('success'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'failed');
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('allows success → cancelled', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('success'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'cancelled');
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('rejects success → active (invalid transition)', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('success'));

      await expect(service.updateState('test-cid', 'active'))
        .to.be.rejectedWith(/invalid state transition/i);
    });

    it('allows settlement_pending → settled', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('settlement_pending'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'settled');
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('allows settlement_pending → failed', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('settlement_pending'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'failed');
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('rejects settlement_pending → active (invalid transition)', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('settlement_pending'));

      await expect(service.updateState('test-cid', 'active'))
        .to.be.rejectedWith(/invalid state transition/i);
    });

    it('rejects settled → any state (terminal state)', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('settled'));

      const nextStates = SOLANA_CAMPAIGN_STATES.filter(s => s !== 'settled');
      for (const nextState of nextStates) {
        await expect(service.updateState('test-cid', nextState))
          .to.be.rejectedWith(/invalid state transition/i);
      }
    });

    it('allows failed → cancelled', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('failed'));
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'cancelled');
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('rejects failed → active (invalid transition)', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('failed'));

      await expect(service.updateState('test-cid', 'active'))
        .to.be.rejectedWith(/invalid state transition/i);
    });

    it('rejects failed → success (invalid transition)', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('failed'));

      await expect(service.updateState('test-cid', 'success'))
        .to.be.rejectedWith(/invalid state transition/i);
    });

    it('rejects cancelled → any state (terminal state)', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('cancelled'));

      const nextStates = SOLANA_CAMPAIGN_STATES.filter(s => s !== 'cancelled');
      for (const nextState of nextStates) {
        await expect(service.updateState('test-cid', nextState))
          .to.be.rejectedWith(/invalid state transition/i);
      }
    });

    it('skips update when state is unchanged', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('active'));

      await service.updateState('test-cid', 'active');

      expect((campaignRepository.updateById as sinon.SinonStub).called).to.equal(false);
    });

    it('rejects update when campaign not found', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(null);

      await expect(service.updateState('nonexistent', 'active'))
        .to.be.rejectedWith(/not found/i);
    });

    it('rejects invalid state value', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves(makeCampaign('draft'));

      await expect(
        service.updateState('test-cid', 'invalid_state' as SolanaCampaignState),
      ).to.be.rejectedWith(/Invalid state/i);
    });
  });

  describe('Collateral Pending Flow', () => {
    it('blocks direct collateral_pending → active (must use /launch)', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves({
        id: 'camp-1',
        campaignId: 'test-cid',
        state: 'collateral_pending',
      } as SolanaCampaign);
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await expect(
        service.updateState('test-cid', 'active'),
      ).to.be.rejectedWith(/launch/i);
      expect((campaignRepository.updateById as sinon.SinonStub).called).to.equal(false);
    });

    it('allows collateral_pending → cancelled', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves({
        id: 'camp-1',
        campaignId: 'test-cid',
        state: 'collateral_pending',
      } as SolanaCampaign);
      (campaignRepository.updateById as sinon.SinonStub).resolves();

      await service.updateState('test-cid', 'cancelled');
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('rejects collateral_pending → settled (invalid transition)', async () => {
      const {service, campaignRepository} = createMockServices();
      (campaignRepository.findOne as sinon.SinonStub).resolves({
        id: 'camp-1',
        campaignId: 'test-cid',
        state: 'collateral_pending',
      } as SolanaCampaign);

      await expect(service.updateState('test-cid', 'settled'))
        .to.be.rejectedWith(/invalid state transition/i);
    });
  });

  describe('Deterministic Campaign ID', () => {
    it('produces same ID for equivalent normalized inputs', () => {
      const {pdaService} = createMockServices();

      const id1 = pdaService.deriveDeterministicId(
        'solana-campaign',
        ['proj-1', 'My Campaign', 'wallet-abc'],
      );
      const id2 = pdaService.deriveDeterministicId(
        'solana-campaign',
        ['PROJ-1', 'my campaign', 'Wallet-ABC'],
      );

      expect(id1).to.equal(id2);
    });

    it('produces different IDs for different project IDs', () => {
      const {pdaService} = createMockServices();

      const id1 = pdaService.deriveDeterministicId(
        'solana-campaign',
        ['proj-1', 'My Campaign', 'wallet-abc'],
      );
      const id2 = pdaService.deriveDeterministicId(
        'solana-campaign',
        ['proj-2', 'My Campaign', 'wallet-abc'],
      );

      expect(id1).to.not.equal(id2);
    });

    it('produces different IDs for different authority wallets', () => {
      const {pdaService} = createMockServices();

      const id1 = pdaService.deriveDeterministicId(
        'solana-campaign',
        ['proj-1', 'My Campaign', 'wallet-abc'],
      );
      const id2 = pdaService.deriveDeterministicId(
        'solana-campaign',
        ['proj-1', 'My Campaign', 'wallet-xyz'],
      );

      expect(id1).to.not.equal(id2);
    });
  });
});
