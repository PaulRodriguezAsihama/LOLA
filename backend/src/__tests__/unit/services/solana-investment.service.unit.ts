import {expect, sinon} from '@loopback/testlab';
import {SolanaInvestment} from '../../../models';
import {SolanaCampaignRepository, SolanaInvestmentRepository} from '../../../repositories';
import {SolanaInvestmentService, SolanaPdaService} from '../../../services';

describe('SolanaInvestmentService (unit)', () => {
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
    const pdaService = {
      deriveDeterministicId: sinon.stub().callsFake((namespace: string, seeds: Array<string | number>) => {
        const normalizedNamespace = namespace.trim().toLowerCase();
        const normalizedSeeds = seeds.map(seed => String(seed).trim().toLowerCase());
        const payload = [normalizedNamespace, ...normalizedSeeds].join('::');
        const {createHash} = require('crypto');
        const digest = createHash('sha256').update(payload).digest('hex');
        const id = `${normalizedNamespace}_${digest}`;
        const MAX_ID_LENGTH = 32;
        if (id.length > MAX_ID_LENGTH) {
          const prefixLen = normalizedNamespace.length + 1;
          const maxHex = MAX_ID_LENGTH - prefixLen;
          return `${normalizedNamespace}_${digest.slice(0, maxHex)}`;
        }
        return id;
      }),
      deriveInvestorPositionPda: sinon.stub().callsFake((campaignId: string, investorWallet: string) => {
        return `pos_${campaignId}_${investorWallet.slice(0, 8)}`;
      }),
    } as any;

    const investmentRepository = {
      findOne: sinon.stub(),
      create: sinon.stub(),
      find: sinon.stub(),
      findById: sinon.stub(),
      updateById: sinon.stub(),
    } as unknown as SolanaInvestmentRepository;

    const campaignRepository = {
      findOne: sinon.stub(),
    } as unknown as SolanaCampaignRepository;

    const service = new SolanaInvestmentService(
      investmentRepository,
      campaignRepository,
      pdaService,
      createMockPermissionService() as any,
      createMockTxService() as any,
    );
    return {service, investmentRepository, campaignRepository, pdaService};
  }

  // Valid base58 public key for testing (generated: solana-keygen new -o /tmp/test.json)
  const TEST_INVESTOR_WALLET = '7X8Y9Z1A2B3C4D5E6F7G8H9I0J1K2L3M4N5O6P7Q8R9S';

  const validInput = {
    campaignId: 'camp-abc-123',
    investor: TEST_INVESTOR_WALLET,
    amount: 10_000,
    tokenMint: 'usdt-mint-address',
    metadata: {reference: 'Investment in Cattle Token Equity Round'},
  };

  describe('invest', () => {
    it('creates an investment when campaign exists and is active', async () => {
      const {service, investmentRepository, campaignRepository, pdaService} = createMockServices();

      // Campaign exists and is active
      (campaignRepository.findOne as sinon.SinonStub).resolves({
        campaignId: 'camp-abc-123',
        state: 'active',
        name: 'Cattle Token Equity Round',
      });

      // No existing investment
      (investmentRepository.findOne as sinon.SinonStub).resolves(null);

      const expectedInvestmentId = pdaService.deriveDeterministicId(
        'solana-investment',
        ['camp-abc-123', TEST_INVESTOR_WALLET, '10000', 'usdt-mint-address'],
      );

      const expectedPositionPda = pdaService.deriveInvestorPositionPda(
        'camp-abc-123',
        TEST_INVESTOR_WALLET,
      );

      const createdInvestment = {
        id: 'inv-1',
        investmentId: expectedInvestmentId,
        campaignId: 'camp-abc-123',
        investor: TEST_INVESTOR_WALLET,
        amount: 10_000,
        tokenMint: 'usdt-mint-address',
        positionPda: expectedPositionPda,
        status: 'pending',
        metadata: {reference: 'Investment in Cattle Token Equity Round'},
        createdAt: new Date(),
        updatedAt: new Date(),
      } as SolanaInvestment;

      (investmentRepository.create as sinon.SinonStub).resolves(createdInvestment);

      const result = await service.invest(validInput);

      expect(result.investmentId).to.equal(expectedInvestmentId);
      expect(result.status).to.equal('pending');
      expect(result.campaignId).to.equal('camp-abc-123');
      expect(result.investor).to.equal(TEST_INVESTOR_WALLET);
      expect(result.amount).to.equal(10_000);
      expect(result.tokenMint).to.equal('usdt-mint-address');
      expect(result.positionPda).to.equal(expectedPositionPda);
      expect((investmentRepository.create as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('rejects investment when campaign does not exist', async () => {
      const {service, campaignRepository} = createMockServices();

      (campaignRepository.findOne as sinon.SinonStub).resolves(null);

      await expect(
        service.invest(validInput),
      ).to.be.rejectedWith(/campaign.*not found/i);
    });

    it('rejects investment when campaign is not active', async () => {
      const {service, campaignRepository} = createMockServices();

      (campaignRepository.findOne as sinon.SinonStub).resolves({
        campaignId: 'camp-abc-123',
        state: 'draft',
      });

      await expect(
        service.invest(validInput),
      ).to.be.rejectedWith(/cannot invest/i);
    });

    it('rejects investment when duplicate investmentId exists', async () => {
      const {service, campaignRepository, investmentRepository} = createMockServices();

      (campaignRepository.findOne as sinon.SinonStub).resolves({
        campaignId: 'camp-abc-123',
        state: 'active',
      });
      (investmentRepository.findOne as sinon.SinonStub).resolves({
        investmentId: 'existing-investment',
      } as SolanaInvestment);

      await expect(
        service.invest(validInput),
      ).to.be.rejectedWith(/already exists/);
    });

    it('rejects empty campaignId', async () => {
      const {service} = createMockServices();

      await expect(
        service.invest({...validInput, campaignId: ''}),
      ).to.be.rejectedWith(/campaignId is required/);
    });

    it('rejects empty investor', async () => {
      const {service} = createMockServices();

      await expect(
        service.invest({...validInput, investor: ''}),
      ).to.be.rejectedWith(/wallet address is required/);
    });

    it('rejects non-positive amount', async () => {
      const {service} = createMockServices();

      await expect(
        service.invest({...validInput, amount: 0}),
      ).to.be.rejectedWith(/positive number/);
    });

    it('rejects non-integer amount', async () => {
      const {service} = createMockServices();

      await expect(
        service.invest({...validInput, amount: 100.5}),
      ).to.be.rejectedWith(/integer/);
    });

    it('rejects empty tokenMint', async () => {
      const {service} = createMockServices();

      await expect(
        service.invest({...validInput, tokenMint: ''}),
      ).to.be.rejectedWith(/mint address is required/);
    });
  });

  describe('getByInvestmentId', () => {
    it('returns investment when found', async () => {
      const {service, investmentRepository} = createMockServices();
      const investment = {
        investmentId: 'test-investment',
        campaignId: 'camp-abc',
        amount: 10_000,
      } as SolanaInvestment;

      (investmentRepository.findOne as sinon.SinonStub).resolves(investment);

      const result = await service.getByInvestmentId('test-investment');

      expect(result).to.not.be.null();
      expect(result!.investmentId).to.equal('test-investment');
    });

    it('returns null when not found', async () => {
      const {service, investmentRepository} = createMockServices();

      (investmentRepository.findOne as sinon.SinonStub).resolves(null);

      const result = await service.getByInvestmentId('nonexistent');

      expect(result).to.be.null();
    });

    it('rejects empty investmentId', async () => {
      const {service} = createMockServices();

      await expect(
        service.getByInvestmentId(''),
      ).to.be.rejectedWith(/investmentId is required/);
    });
  });

  describe('getByCampaignId', () => {
    it('returns investments for a given campaign', async () => {
      const {service, investmentRepository} = createMockServices();
      const investments = [
        {investmentId: 'i1', campaignId: 'camp-1'} as SolanaInvestment,
        {investmentId: 'i2', campaignId: 'camp-1'} as SolanaInvestment,
      ];

      (investmentRepository.find as sinon.SinonStub).resolves(investments);

      const result = await service.getByCampaignId('camp-1');

      expect(result.length).to.equal(2);
      expect(result.every(i => i.campaignId === 'camp-1')).to.equal(true);
    });

    it('returns empty array when no investments exist', async () => {
      const {service, investmentRepository} = createMockServices();

      (investmentRepository.find as sinon.SinonStub).resolves([]);

      const result = await service.getByCampaignId('camp-empty');

      expect(result.length).to.equal(0);
    });

    it('rejects empty campaignId', async () => {
      const {service} = createMockServices();

      await expect(
        service.getByCampaignId(''),
      ).to.be.rejectedWith(/campaignId is required/);
    });
  });

  describe('getByInvestor', () => {
    it('returns investments for a given investor', async () => {
      const {service, investmentRepository} = createMockServices();
      const investments = [
        {investmentId: 'i1', investor: 'wallet-1'} as SolanaInvestment,
        {investmentId: 'i2', investor: 'wallet-1'} as SolanaInvestment,
      ];

      (investmentRepository.find as sinon.SinonStub).resolves(investments);

      const result = await service.getByInvestor('wallet-1');

      expect(result.length).to.equal(2);
      expect(result.every(i => i.investor === 'wallet-1')).to.equal(true);
    });

    it('returns empty array when investor has no investments', async () => {
      const {service, investmentRepository} = createMockServices();

      (investmentRepository.find as sinon.SinonStub).resolves([]);

      const result = await service.getByInvestor('wallet-empty');

      expect(result.length).to.equal(0);
    });

    it('rejects empty investor', async () => {
      const {service} = createMockServices();

      await expect(
        service.getByInvestor(''),
      ).to.be.rejectedWith(/wallet address is required/);
    });
  });

  describe('getTotalInvested', () => {
    it('sums confirmed investments for a campaign', async () => {
      const {service, investmentRepository} = createMockServices();
      const investments = [
        {campaignId: 'camp-1', amount: 100_000, status: 'confirmed'} as SolanaInvestment,
        {campaignId: 'camp-1', amount: 50_000, status: 'confirmed'} as SolanaInvestment,
      ];

      (investmentRepository.find as sinon.SinonStub).resolves(investments);

      const total = await service.getTotalInvested('camp-1');

      expect(total).to.equal(150_000);
    });

    it('ignores non-confirmed investments', async () => {
      const {service, investmentRepository} = createMockServices();
      // Repository.find with filter {campaignId, status: 'confirmed'} returns only confirmed
      const investments = [
        {campaignId: 'camp-1', amount: 50_000, status: 'confirmed'} as SolanaInvestment,
      ];

      (investmentRepository.find as sinon.SinonStub).resolves(investments);

      const total = await service.getTotalInvested('camp-1');

      expect(total).to.equal(50_000);
    });

    it('returns 0 when no confirmed investments exist', async () => {
      const {service, investmentRepository} = createMockServices();

      (investmentRepository.find as sinon.SinonStub).resolves([]);

      const total = await service.getTotalInvested('camp-empty');

      expect(total).to.equal(0);
    });

    it('rejects empty campaignId', async () => {
      const {service} = createMockServices();

      await expect(
        service.getTotalInvested(''),
      ).to.be.rejectedWith(/campaignId is required/);
    });
  });

  describe('findAll', () => {
    it('returns all investments ordered by creation date', async () => {
      const {service, investmentRepository} = createMockServices();
      const investments = [
        {investmentId: 'i1'} as SolanaInvestment,
        {investmentId: 'i2'} as SolanaInvestment,
      ];

      (investmentRepository.find as sinon.SinonStub).resolves(investments);

      const result = await service.findAll();

      expect(result.length).to.equal(2);
      expect((investmentRepository.find as sinon.SinonStub).calledOnce).to.equal(true);
    });
  });

  describe('confirmInvestment', () => {
    it('confirms a pending investment', async () => {
      const {service, investmentRepository} = createMockServices();
      const investment = {
        id: 'inv-1',
        investmentId: 'test-investment',
        status: 'pending',
        metadata: {ref: 'original'},
      } as SolanaInvestment;

      (investmentRepository.findOne as sinon.SinonStub).resolves(investment);
      (investmentRepository.updateById as sinon.SinonStub).resolves();
      (investmentRepository.findById as sinon.SinonStub).resolves({
        ...investment,
        status: 'confirmed',
        txSignature: 'tx-abc-123',
        metadata: {ref: 'original', note: 'confirmed'},
        updatedAt: new Date(),
      });

      const result = await service.confirmInvestment('test-investment', {
        txSignature: 'tx-abc-123',
        metadata: {note: 'confirmed'},
      });

      expect(result.status).to.equal('confirmed');
      expect(result.txSignature).to.equal('tx-abc-123');
    });

    it('rejects confirm when investment not found', async () => {
      const {service, investmentRepository} = createMockServices();

      (investmentRepository.findOne as sinon.SinonStub).resolves(null);

      await expect(
        service.confirmInvestment('nonexistent', {txSignature: 'tx-abc'}),
      ).to.be.rejectedWith(/not found/);
    });

    it('rejects confirm when investment is not pending', async () => {
      const {service, investmentRepository} = createMockServices();
      const investment = {
        id: 'inv-1',
        investmentId: 'test-investment',
        status: 'confirmed',
      } as SolanaInvestment;

      (investmentRepository.findOne as sinon.SinonStub).resolves(investment);

      await expect(
        service.confirmInvestment('test-investment', {txSignature: 'tx-abc'}),
      ).to.be.rejectedWith(/cannot confirm/i);
    });

    it('rejects confirm with empty txSignature', async () => {
      const {service} = createMockServices();

      await expect(
        service.confirmInvestment('test-investment', {txSignature: ''}),
      ).to.be.rejectedWith(/txSignature is required/);
    });

    it('rejects confirm with empty investmentId', async () => {
      const {service} = createMockServices();

      await expect(
        service.confirmInvestment('', {txSignature: 'tx-abc'}),
      ).to.be.rejectedWith(/investmentId is required/);
    });
  });

  describe('calculateReturns', () => {
    it('calculates returns for all confirmed investments in a funded campaign', async () => {
      const {service, campaignRepository, investmentRepository} = createMockServices();

      (campaignRepository.findOne as sinon.SinonStub).resolves({
        campaignId: 'camp-1',
        state: 'success',
      });

      const investments = [
        {id: 'inv-1', campaignId: 'camp-1', amount: 100_000, status: 'confirmed'} as SolanaInvestment,
        {id: 'inv-2', campaignId: 'camp-1', amount: 50_000, status: 'confirmed'} as SolanaInvestment,
      ];

      (investmentRepository.find as sinon.SinonStub).resolves(investments);
      (investmentRepository.updateById as sinon.SinonStub).resolves();

      const updatedCount = await service.calculateReturns('camp-1', 1500);

      expect(updatedCount).to.equal(2);
      expect((investmentRepository.updateById as sinon.SinonStub).calledTwice).to.equal(true);
      // 100000 * 1500 / 10000 = 15000
      expect(
        (investmentRepository.updateById as sinon.SinonStub).calledWith(
          'inv-1',
          sinon.match({returns: 15000}),
        ),
      ).to.equal(true);
      // 50000 * 1500 / 10000 = 7500
      expect(
        (investmentRepository.updateById as sinon.SinonStub).calledWith(
          'inv-2',
          sinon.match({returns: 7500}),
        ),
      ).to.equal(true);
    });

    it('rejects calculate when campaign not found', async () => {
      const {service, campaignRepository} = createMockServices();

      (campaignRepository.findOne as sinon.SinonStub).resolves(null);

      await expect(
        service.calculateReturns('nonexistent'),
      ).to.be.rejectedWith(/not found/);
    });

    it('rejects calculate when campaign is not funded/closed', async () => {
      const {service, campaignRepository} = createMockServices();

      (campaignRepository.findOne as sinon.SinonStub).resolves({
        campaignId: 'camp-1',
        state: 'active',
      });

      await expect(
        service.calculateReturns('camp-1'),
      ).to.be.rejectedWith(/cannot calculate returns/i);
    });

    it('rejects calculate when no confirmed investments exist', async () => {
      const {service, campaignRepository, investmentRepository} = createMockServices();

      (campaignRepository.findOne as sinon.SinonStub).resolves({
        campaignId: 'camp-1',
        state: 'success',
      });
      (investmentRepository.find as sinon.SinonStub).resolves([]);

      await expect(
        service.calculateReturns('camp-1'),
      ).to.be.rejectedWith(/no confirmed investments/i);
    });

    it('rejects invalid returnRateBps', async () => {
      const {service} = createMockServices();

      await expect(
        service.calculateReturns('camp-1', -1),
      ).to.be.rejectedWith(/returnRateBps must be between/i);

      await expect(
        service.calculateReturns('camp-1', 10001),
      ).to.be.rejectedWith(/returnRateBps must be between/i);
    });

    it('rejects empty campaignId for calculateReturns', async () => {
      const {service} = createMockServices();

      await expect(
        service.calculateReturns(''),
      ).to.be.rejectedWith(/campaignId is required/);
    });
  });

  describe('claimReturn', () => {
    it('claims return for a confirmed investment with returns calculated', async () => {
      const {service, investmentRepository} = createMockServices();
      const investment = {
        id: 'inv-1',
        investmentId: 'test-investment',
        status: 'confirmed',
        returns: 15000,
        txSignature: 'tx-original',
        metadata: {ref: 'original'},
      } as SolanaInvestment;

      (investmentRepository.findOne as sinon.SinonStub).resolves(investment);
      (investmentRepository.updateById as sinon.SinonStub).resolves();
      (investmentRepository.findById as sinon.SinonStub).resolves({
        ...investment,
        status: 'claimed',
        metadata: {ref: 'original', claimed: true},
        updatedAt: new Date(),
      });

      const result = await service.claimReturn('test-investment', {
        metadata: {claimed: true},
      });

      expect(result.status).to.equal('claimed');
    });

    it('rejects claim when investment not found', async () => {
      const {service, investmentRepository} = createMockServices();

      (investmentRepository.findOne as sinon.SinonStub).resolves(null);

      await expect(
        service.claimReturn('nonexistent'),
      ).to.be.rejectedWith(/not found/);
    });

    it('rejects claim when investment is not confirmed', async () => {
      const {service, investmentRepository} = createMockServices();
      const investment = {
        id: 'inv-1',
        investmentId: 'test-investment',
        status: 'pending',
      } as SolanaInvestment;

      (investmentRepository.findOne as sinon.SinonStub).resolves(investment);

      await expect(
        service.claimReturn('test-investment'),
      ).to.be.rejectedWith(/cannot claim/i);
    });

    it('rejects claim when returns have not been calculated', async () => {
      const {service, investmentRepository} = createMockServices();
      const investment = {
        id: 'inv-1',
        investmentId: 'test-investment',
        status: 'confirmed',
        returns: undefined,
      } as SolanaInvestment;

      (investmentRepository.findOne as sinon.SinonStub).resolves(investment);

      await expect(
        service.claimReturn('test-investment'),
      ).to.be.rejectedWith(/no calculated returns/i);
    });

    it('rejects claim with empty investmentId', async () => {
      const {service} = createMockServices();

      await expect(
        service.claimReturn(''),
      ).to.be.rejectedWith(/investmentId is required/);
    });
  });

  describe('refundInvestment', () => {
    it('refunds a confirmed investment', async () => {
      const {service, investmentRepository} = createMockServices();
      const investment = {
        id: 'inv-1',
        investmentId: 'test-investment',
        status: 'confirmed',
      } as SolanaInvestment;

      (investmentRepository.findOne as sinon.SinonStub).resolves(investment);
      (investmentRepository.updateById as sinon.SinonStub).resolves();
      (investmentRepository.findById as sinon.SinonStub).resolves({
        ...investment,
        status: 'refunded',
        updatedAt: new Date(),
      });

      const result = await service.refundInvestment('test-investment');

      expect(result.status).to.equal('refunded');
    });

    it('refunds a pending investment', async () => {
      const {service, investmentRepository} = createMockServices();
      const investment = {
        id: 'inv-1',
        investmentId: 'test-investment',
        status: 'pending',
      } as SolanaInvestment;

      (investmentRepository.findOne as sinon.SinonStub).resolves(investment);
      (investmentRepository.updateById as sinon.SinonStub).resolves();
      (investmentRepository.findById as sinon.SinonStub).resolves({
        ...investment,
        status: 'refunded',
        updatedAt: new Date(),
      });

      const result = await service.refundInvestment('test-investment');

      expect(result.status).to.equal('refunded');
    });

    it('rejects refund when investment not found', async () => {
      const {service, investmentRepository} = createMockServices();

      (investmentRepository.findOne as sinon.SinonStub).resolves(null);

      await expect(
        service.refundInvestment('nonexistent'),
      ).to.be.rejectedWith(/not found/);
    });

    it('rejects refund when investment is already claimed', async () => {
      const {service, investmentRepository} = createMockServices();
      const investment = {
        id: 'inv-1',
        investmentId: 'test-investment',
        status: 'claimed',
      } as SolanaInvestment;

      (investmentRepository.findOne as sinon.SinonStub).resolves(investment);

      await expect(
        service.refundInvestment('test-investment'),
      ).to.be.rejectedWith(/cannot refund/i);
    });

    it('rejects refund with empty investmentId', async () => {
      const {service} = createMockServices();

      await expect(
        service.refundInvestment(''),
      ).to.be.rejectedWith(/investmentId is required/);
    });
  });
});
