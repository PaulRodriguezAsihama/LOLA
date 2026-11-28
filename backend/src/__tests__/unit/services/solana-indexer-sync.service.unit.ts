import {expect, sinon} from '@loopback/testlab';
import {
  SolanaCampaignRepository,
  SolanaCollateralRepository,
  SolanaInvestmentRepository,
  SolanaTxRepository,
} from '../../../repositories';
import {SolanaIndexerSyncService} from '../../../services/solana-indexer-sync.service';

describe('SolanaIndexerSyncService (unit)', () => {
  function createMockServices() {
    const txRepository = {
      findOne: sinon.stub(),
      create: sinon.stub(),
      updateById: sinon.stub(),
      find: sinon.stub(),
    } as unknown as SolanaTxRepository;

    const campaignRepository = {
      findOne: sinon.stub(),
      updateById: sinon.stub(),
      find: sinon.stub(),
    } as unknown as SolanaCampaignRepository;

    const investmentRepository = {
      findOne: sinon.stub(),
      updateById: sinon.stub(),
      find: sinon.stub(),
    } as unknown as SolanaInvestmentRepository;

    const collateralRepository = {
      findOne: sinon.stub(),
      updateById: sinon.stub(),
      find: sinon.stub(),
    } as unknown as SolanaCollateralRepository;

    const service = new SolanaIndexerSyncService(
      txRepository,
      campaignRepository,
      investmentRepository,
      collateralRepository,
    );

    return {
      service,
      txRepository,
      campaignRepository,
      investmentRepository,
      collateralRepository,
    };
  }

  describe('syncBatch', () => {
    it('updates existing records and creates missing tx rows', async () => {
      const {
        service,
        txRepository,
        campaignRepository,
        investmentRepository,
        collateralRepository,
      } = createMockServices();

      (txRepository.findOne as sinon.SinonStub)
        .onFirstCall().resolves({
          id: 'tx-row-1',
          txId: 'tx-existing',
          metadata: {},
        })
        .onSecondCall().resolves(null);

      (campaignRepository.findOne as sinon.SinonStub).resolves({
        id: 'campaign-row-1',
        campaignId: 'camp-1',
        metadata: {},
      });

      (investmentRepository.findOne as sinon.SinonStub).resolves({
        id: 'investment-row-1',
        investmentId: 'inv-1',
        metadata: {},
      });

      (collateralRepository.findOne as sinon.SinonStub).resolves({
        id: 'collateral-row-1',
        depositId: 'dep-1',
        metadata: {},
      });

      const result = await service.syncBatch({
        source: 'solana-indexer-worker',
        slot: 12345,
        blockTime: '2026-08-08T00:00:00.000Z',
        transactions: [
          {txId: 'tx-existing', status: 'confirmed', signature: 'sig-1'},
          {txId: 'tx-new', status: 'failed', errorType: 'timeout', errorMessage: 'rpc timeout'},
        ],
        campaigns: [{campaignId: 'camp-1', state: 'success'}],
        investments: [{investmentId: 'inv-1', status: 'confirmed', txSignature: 'sig-invest'}],
        collaterals: [{depositId: 'dep-1', status: 'confirmed', txSignature: 'sig-collateral'}],
      });

      expect(result.updated.transactions).to.equal(1);
      expect(result.created.transactions).to.equal(1);
      expect(result.updated.campaigns).to.equal(1);
      expect(result.updated.investments).to.equal(1);
      expect(result.updated.collaterals).to.equal(1);
      expect((txRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
      expect((txRepository.create as sinon.SinonStub).calledOnce).to.equal(true);
      expect((campaignRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
      expect((investmentRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
      expect((collateralRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('tracks missing references without failing the whole batch', async () => {
      const {
        service,
        txRepository,
        campaignRepository,
        investmentRepository,
        collateralRepository,
      } = createMockServices();

      (txRepository.findOne as sinon.SinonStub).resolves(null);
      (campaignRepository.findOne as sinon.SinonStub).resolves(null);
      (investmentRepository.findOne as sinon.SinonStub).resolves(null);
      (collateralRepository.findOne as sinon.SinonStub).resolves(null);

      const result = await service.syncBatch({
        source: 'solana-indexer-worker',
        transactions: [{txId: 'tx-new', status: 'pending'}],
        campaigns: [{campaignId: 'missing-campaign', state: 'active'}],
        investments: [{investmentId: 'missing-investment', status: 'pending'}],
        collaterals: [{depositId: 'missing-deposit', status: 'pending'}],
      });

      expect(result.skipped.campaignsNotFound).to.deepEqual(['missing-campaign']);
      expect(result.skipped.investmentsNotFound).to.deepEqual(['missing-investment']);
      expect(result.skipped.collateralsNotFound).to.deepEqual(['missing-deposit']);
      expect(result.created.transactions).to.equal(1);
    });

    it('rejects an empty batch payload', async () => {
      const {service} = createMockServices();

      await expect(
        service.syncBatch({source: 'indexer'}),
      ).to.be.rejectedWith(/At least one sync item is required/);
    });
  });

  describe('getDashboardSummary', () => {
    it('returns aggregate counters and latest timestamps', async () => {
      const {
        service,
        txRepository,
        campaignRepository,
        investmentRepository,
        collateralRepository,
      } = createMockServices();

      (campaignRepository.find as sinon.SinonStub).resolves([
        {state: 'active', updatedAt: '2026-08-08T00:00:00.000Z'},
        {state: 'active', updatedAt: '2026-08-09T00:00:00.000Z'},
        {state: 'success', updatedAt: '2026-08-10T00:00:00.000Z'},
      ]);

      (investmentRepository.find as sinon.SinonStub).resolves([
        {status: 'confirmed', updatedAt: '2026-08-07T00:00:00.000Z'},
      ]);

      (collateralRepository.find as sinon.SinonStub).resolves([
        {status: 'confirmed', updatedAt: '2026-08-06T00:00:00.000Z'},
      ]);

      (txRepository.find as sinon.SinonStub).resolves([
        {status: 'pending', updatedAt: '2026-08-05T00:00:00.000Z'},
        {status: 'confirmed', updatedAt: '2026-08-11T00:00:00.000Z'},
      ]);

      const summary = await service.getDashboardSummary();

      expect(summary.campaigns.total).to.equal(3);
      expect(summary.campaigns.byState.active).to.equal(2);
      expect(summary.transactions.byStatus.confirmed).to.equal(1);
      expect(summary.latestUpdates.transactionUpdatedAt).to.equal('2026-08-11T00:00:00.000Z');
    });
  });
});
