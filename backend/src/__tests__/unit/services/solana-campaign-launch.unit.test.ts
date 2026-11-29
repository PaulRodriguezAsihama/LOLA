import {expect, sinon} from '@loopback/testlab';
import {SolanaCampaign} from '../../../models';
import {SolanaCampaignRepository, SolanaCollateralRepository, SolanaProjectRepository} from '../../../repositories';
import {
  CampaignTemplateService,
  SolanaCampaignLaunchService,
  SolanaCampaignService,
  SolanaPdaService,
} from '../../../services';
import {LaunchPreflightResult} from '../../../services/solana-campaign-launch.service';
import {SolanaAnchorClientService} from '../../../solana/anchor-client.service';

/**
 * launchCampaign() activates on-chain and then mirrors the new state into the DB.
 * It used to call SolanaCampaignService.updateState('active'), which blocks
 * direct transitions to `active`, so every launch reported an error even though
 * the campaign was already active on-chain (and the DB stayed in `draft`).
 */
describe('SolanaCampaignLaunchService — launchCampaign (unit)', () => {
  type MutableCampaign = Pick<SolanaCampaign, 'id' | 'campaignId' | 'state' | 'name' | 'projectId' | 'metadata'>;

  function setup(opts: {collateralRequired: number; kind?: string}) {
    const campaign: MutableCampaign = {
      id: 'camp-1',
      campaignId: 'meme-cid',
      state: 'draft',
      name: 'VACA Launch',
      projectId: 'proj-1',
      metadata: opts.kind ? {kind: opts.kind} : {},
    };

    const campaignRepository = {
      findOne: sinon.stub().callsFake(async () => ({...campaign})),
      updateById: sinon.stub().callsFake(async (_id: string, data: Partial<MutableCampaign>) => {
        Object.assign(campaign, data);
      }),
    } as unknown as SolanaCampaignRepository;

    const collateralRepository = {
      find: sinon.stub().resolves([]),
    } as unknown as SolanaCollateralRepository;

    // On-chain state as seen by fetchCampaign (advanced by the stubs below).
    let onChainState: Record<string, object> = {draft: {}};
    const anchorClient = {
      activateCampaign: sinon.stub().callsFake(async () => {
        onChainState = {active: {}};
        return 'activate-sig';
      }),
      fetchCampaign: sinon.stub().callsFake(async () => ({state: onChainState})),
    } as unknown as SolanaAnchorClientService;

    const permissionService = {
      assertRole: sinon.stub(),
      assertPlatformActive: sinon.stub().resolves(),
    };
    const txService = {logStateTransition: sinon.stub().resolves()};

    const campaignService = new SolanaCampaignService(
      campaignRepository,
      {findOne: sinon.stub()} as unknown as SolanaProjectRepository,
      {getLatest: sinon.stub()} as unknown as CampaignTemplateService,
      new SolanaPdaService(),
      permissionService as any,
      txService as any,
      anchorClient,
    );

    const launchService = new SolanaCampaignLaunchService(
      campaignRepository,
      collateralRepository,
      campaignService,
      {} as any, // SolanaCollateralService (not used: deposit goes direct)
      anchorClient,
      new SolanaPdaService(),
      permissionService as any,
      txService as any,
    );

    const preflight: LaunchPreflightResult = {
      campaignId: 'meme-cid',
      dbState: 'draft',
      onChainState: 'draft',
      canLaunch: true,
      blockers: [],
      warnings: [],
      collateral: {
        mint: 'USDT111111111111111111111111111111111111111',
        decimals: 6,
        required: opts.collateralRequired,
        depositedOnChain: 0,
        depositedInDb: 0,
        remaining: opts.collateralRequired,
        backendBalance: opts.collateralRequired,
      },
      schedule: {startDate: '', endDate: '', startReached: true, endPassed: false},
      authority: {backendWallet: 'ops-wallet', platformOperationsAuthority: 'ops-wallet', matches: true},
      transactions: {depositSignature: null, activationSignature: null},
      project: {mint: 'mint', existsOnChain: true},
    };
    sinon.stub(launchService, 'getLaunchStatus').resolves(preflight);

    return {
      campaign,
      campaignRepository,
      anchorClient,
      txService,
      launchService,
      setOnChainState: (s: Record<string, object>) => {
        onChainState = s;
      },
    };
  }

  afterEach(() => sinon.restore());

  it('launches a zero-collateral memecoin: no deposit, activates and marks the DB active', async () => {
    const {campaign, anchorClient, txService, launchService} = setup({collateralRequired: 0, kind: 'meme-launch'});
    const depositDirect = sinon.stub(launchService as any, 'executeDepositCollateralDirect');

    const result = await launchService.launchCampaign('meme-cid', 'SUPER', 'admin-user');

    expect(result.errors).to.deepEqual([]);
    expect(result.success).to.equal(true);
    expect(result.newDbState).to.equal('active');
    expect(result.steps.deposit).to.be.undefined();
    expect(depositDirect.called).to.equal(false);
    expect((anchorClient.activateCampaign as sinon.SinonStub).calledOnceWith('meme-cid')).to.equal(true);
    expect(campaign.state).to.equal('active');
    expect(
      txService.logStateTransition.calledWith(
        sinon.match({entityId: 'meme-cid', previousState: 'draft', newState: 'active', metadata: sinon.match({source: 'on-chain'})}),
      ),
    ).to.equal(true);
  });

  it('launches a campaign with collateral: deposits, activates and marks the DB active', async () => {
    const {campaign, anchorClient, launchService, setOnChainState} = setup({collateralRequired: 200_000});
    sinon.stub(launchService as any, 'executeDepositCollateralDirect').callsFake(async () => {
      setOnChainState({collateralPending: {}});
      return 'deposit-sig';
    });
    sinon.stub(launchService as any, 'recordOrConfirmDeposit').resolves();

    const result = await launchService.launchCampaign('meme-cid', 'SUPER', 'admin-user');

    expect(result.errors).to.deepEqual([]);
    expect(result.success).to.equal(true);
    expect(result.steps.deposit?.signature).to.equal('deposit-sig');
    expect((anchorClient.activateCampaign as sinon.SinonStub).calledOnce).to.equal(true);
    expect(campaign.state).to.equal('active');
  });

  it('treats both `meme` and `meme-launch` metadata kinds as memecoins', () => {
    const {launchService} = setup({collateralRequired: 0});
    const isMeme = (metadata: object) => (launchService as any).isMemeLaunchCampaign({metadata});

    expect(isMeme({kind: 'meme-launch'})).to.equal(true);
    expect(isMeme({kind: 'meme'})).to.equal(true);
    expect(isMeme({type: 'meme-launch'})).to.equal(true);
    expect(isMeme({kind: 'equity'})).to.equal(false);
    expect(isMeme({})).to.equal(false);
  });
});

describe('SolanaCampaignService — syncStateFromChain (unit)', () => {
  function setup(state: string) {
    const campaign = {id: 'camp-1', campaignId: 'cid', state, name: 'C', projectId: 'p'};
    const campaignRepository = {
      findOne: sinon.stub().resolves(campaign),
      updateById: sinon.stub().resolves(),
    } as unknown as SolanaCampaignRepository;
    const txService = {logStateTransition: sinon.stub().resolves()};
    const service = new SolanaCampaignService(
      campaignRepository,
      {findOne: sinon.stub()} as unknown as SolanaProjectRepository,
      {getLatest: sinon.stub()} as unknown as CampaignTemplateService,
      new SolanaPdaService(),
      {assertRole: sinon.stub(), assertPlatformActive: sinon.stub().resolves()} as any,
      txService as any,
    );
    return {service, campaignRepository, txService};
  }

  afterEach(() => sinon.restore());

  it('allows draft → active (blocked in updateState, allowed when mirroring the chain)', async () => {
    const {service, campaignRepository} = setup('draft');

    await expect(service.updateState('cid', 'active')).to.be.rejectedWith(/launch/i);
    await service.syncStateFromChain('cid', 'active');

    expect(
      (campaignRepository.updateById as sinon.SinonStub).calledWith('camp-1', sinon.match({state: 'active'})),
    ).to.equal(true);
  });

  it('still rejects transitions the program does not allow', async () => {
    const {service, campaignRepository} = setup('settled');

    await expect(service.syncStateFromChain('cid', 'active')).to.be.rejectedWith(/Invalid state transition/);
    expect((campaignRepository.updateById as sinon.SinonStub).called).to.equal(false);
  });

  it('is a no-op when the DB already has that state', async () => {
    const {service, campaignRepository, txService} = setup('active');

    await service.syncStateFromChain('cid', 'active');

    expect((campaignRepository.updateById as sinon.SinonStub).called).to.equal(false);
    expect(txService.logStateTransition.called).to.equal(false);
  });
});
