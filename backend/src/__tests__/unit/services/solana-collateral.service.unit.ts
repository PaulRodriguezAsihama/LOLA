import {expect, sinon} from '@loopback/testlab';
import {SolanaCollateral} from '../../../models';
import {SolanaCampaignRepository, SolanaCollateralRepository} from '../../../repositories';
import {SolanaCollateralService, SolanaPdaService} from '../../../services';

describe('SolanaCollateralService (unit)', () => {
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
    } as any;

    const collateralRepository = {
      findOne: sinon.stub(),
      create: sinon.stub(),
      find: sinon.stub(),
      findById: sinon.stub(),
      updateById: sinon.stub(),
    } as unknown as SolanaCollateralRepository;

    const campaignRepository = {
      findOne: sinon.stub(),
    } as unknown as SolanaCampaignRepository;

    const service = new SolanaCollateralService(
      collateralRepository,
      campaignRepository,
      pdaService,
      createMockPermissionService() as any,
      createMockTxService() as any,
    );
    return {service, collateralRepository, campaignRepository, pdaService};
  }

  const validInput = {
    campaignId: 'camp-abc-123',
    depositor: 'wallet-treasury-001',
    amount: 100_000,
    collateralMint: 'usdt-mint-address',
    metadata: {reference: 'Collateral for Cattle Token Equity Round'},
  };

  describe('deposit', () => {
    it('creates a collateral deposit when campaign exists and is in draft state', async () => {
      const {service, collateralRepository, campaignRepository, pdaService} = createMockServices();

      // Campaign exists and is in draft state
      (campaignRepository.findOne as sinon.SinonStub).resolves({
        campaignId: 'camp-abc-123',
        state: 'draft',
        name: 'Cattle Token Equity Round',
      });

      // No existing deposit
      (collateralRepository.findOne as sinon.SinonStub).resolves(null);

      const expectedDepositId = pdaService.deriveDeterministicId(
        'collateral-deposit',
        ['camp-abc-123', 'wallet-treasury-001', '100000', 'usdt-mint-address'],
      );

      const createdDeposit = {
        id: 'coll-1',
        depositId: expectedDepositId,
        campaignId: 'camp-abc-123',
        depositor: 'wallet-treasury-001',
        amount: 100_000,
        collateralMint: 'usdt-mint-address',
        status: 'pending',
        metadata: {reference: 'Collateral for Cattle Token Equity Round'},
        createdAt: new Date(),
        updatedAt: new Date(),
      } as SolanaCollateral;

      (collateralRepository.create as sinon.SinonStub).resolves(createdDeposit);
      // deposit() now always executes the on-chain instruction; stub it here
      // (no Solana client in unit tests).
      const onChain = sinon.stub(service, 'executeDepositCollateralOnChain').resolves('test-signature');

      const result = await service.deposit(validInput);

      expect(onChain.calledOnceWith(validInput, createdDeposit)).to.equal(true);

      expect(result.depositId).to.equal(expectedDepositId);
      expect(result.status).to.equal('pending');
      expect(result.campaignId).to.equal('camp-abc-123');
      expect(result.depositor).to.equal('wallet-treasury-001');
      expect(result.amount).to.equal(100_000);
      expect(result.collateralMint).to.equal('usdt-mint-address');
      expect((collateralRepository.create as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('rejects deposit when campaign does not exist', async () => {
      const {service, campaignRepository} = createMockServices();

      (campaignRepository.findOne as sinon.SinonStub).resolves(null);

      await expect(
        service.deposit(validInput),
      ).to.be.rejectedWith(/campaign.*not found/i);
    });

    it('rejects deposit when campaign is not in draft state', async () => {
      const {service, campaignRepository} = createMockServices();

      (campaignRepository.findOne as sinon.SinonStub).resolves({
        campaignId: 'camp-abc-123',
        state: 'active',
      });

      await expect(
        service.deposit(validInput),
      ).to.be.rejectedWith(/cannot deposit/i);
    });

    it('rejects deposit when duplicate depositId exists', async () => {
      const {service, campaignRepository, collateralRepository} = createMockServices();

      (campaignRepository.findOne as sinon.SinonStub).resolves({
        campaignId: 'camp-abc-123',
        state: 'draft',
      });
      (collateralRepository.findOne as sinon.SinonStub).resolves({
        depositId: 'existing-deposit',
      } as SolanaCollateral);

      await expect(
        service.deposit(validInput),
      ).to.be.rejectedWith(/already exists/);
    });

    it('rejects empty campaignId', async () => {
      const {service} = createMockServices();

      await expect(
        service.deposit({...validInput, campaignId: ''}),
      ).to.be.rejectedWith(/campaignId is required/);
    });

    it('rejects empty depositor', async () => {
      const {service} = createMockServices();

      await expect(
        service.deposit({...validInput, depositor: ''}),
      ).to.be.rejectedWith(/wallet address is required/);
    });

    it('rejects non-positive amount', async () => {
      const {service} = createMockServices();

      await expect(
        service.deposit({...validInput, amount: 0}),
      ).to.be.rejectedWith(/positive number/);
    });

    it('rejects non-integer amount', async () => {
      const {service} = createMockServices();

      await expect(
        service.deposit({...validInput, amount: 100.5}),
      ).to.be.rejectedWith(/integer/);
    });

    it('rejects empty collateralMint', async () => {
      const {service} = createMockServices();

      await expect(
        service.deposit({...validInput, collateralMint: ''}),
      ).to.be.rejectedWith(/mint address is required/);
    });
  });

  describe('getByDepositId', () => {
    it('returns deposit when found', async () => {
      const {service, collateralRepository} = createMockServices();
      const deposit = {
        depositId: 'test-deposit',
        campaignId: 'camp-abc',
        amount: 50_000,
      } as SolanaCollateral;

      (collateralRepository.findOne as sinon.SinonStub).resolves(deposit);

      const result = await service.getByDepositId('test-deposit');

      expect(result).to.not.be.null();
      expect(result!.depositId).to.equal('test-deposit');
    });

    it('returns null when not found', async () => {
      const {service, collateralRepository} = createMockServices();

      (collateralRepository.findOne as sinon.SinonStub).resolves(null);

      const result = await service.getByDepositId('nonexistent');

      expect(result).to.be.null();
    });

    it('rejects empty depositId', async () => {
      const {service} = createMockServices();

      await expect(
        service.getByDepositId(''),
      ).to.be.rejectedWith(/depositId is required/);
    });
  });

  describe('getByCampaignId', () => {
    it('returns deposits for a given campaign', async () => {
      const {service, collateralRepository} = createMockServices();
      const deposits = [
        {depositId: 'd1', campaignId: 'camp-1'} as SolanaCollateral,
        {depositId: 'd2', campaignId: 'camp-1'} as SolanaCollateral,
      ];

      (collateralRepository.find as sinon.SinonStub).resolves(deposits);

      const result = await service.getByCampaignId('camp-1');

      expect(result.length).to.equal(2);
      expect(result.every(d => d.campaignId === 'camp-1')).to.equal(true);
    });

    it('returns empty array when no deposits exist', async () => {
      const {service, collateralRepository} = createMockServices();

      (collateralRepository.find as sinon.SinonStub).resolves([]);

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

  describe('getTotalCollateral', () => {
    it('sums confirmed deposits for a campaign', async () => {
      const {service, collateralRepository} = createMockServices();
      const deposits = [
        {campaignId: 'camp-1', amount: 100_000, status: 'confirmed'} as SolanaCollateral,
        {campaignId: 'camp-1', amount: 50_000, status: 'confirmed'} as SolanaCollateral,
      ];

      (collateralRepository.find as sinon.SinonStub).resolves(deposits);

      const total = await service.getTotalCollateral('camp-1');

      expect(total).to.equal(150_000);
    });

    it('ignores non-confirmed deposits', async () => {
      const {service, collateralRepository} = createMockServices();
      // Repository.find with filter {campaignId, status: 'confirmed'} returns only confirmed
      const deposits = [
        {campaignId: 'camp-1', amount: 50_000, status: 'confirmed'} as SolanaCollateral,
      ];

      (collateralRepository.find as sinon.SinonStub).resolves(deposits);

      const total = await service.getTotalCollateral('camp-1');

      expect(total).to.equal(50_000);
    });

    it('returns 0 when no confirmed deposits exist', async () => {
      const {service, collateralRepository} = createMockServices();

      (collateralRepository.find as sinon.SinonStub).resolves([]);

      const total = await service.getTotalCollateral('camp-empty');

      expect(total).to.equal(0);
    });

    it('rejects empty campaignId', async () => {
      const {service} = createMockServices();

      await expect(
        service.getTotalCollateral(''),
      ).to.be.rejectedWith(/campaignId is required/);
    });
  });

  describe('findAll', () => {
    it('returns all deposits ordered by creation date', async () => {
      const {service, collateralRepository} = createMockServices();
      const deposits = [
        {depositId: 'd1'} as SolanaCollateral,
        {depositId: 'd2'} as SolanaCollateral,
      ];

      (collateralRepository.find as sinon.SinonStub).resolves(deposits);

      const result = await service.findAll();

      expect(result.length).to.equal(2);
      expect((collateralRepository.find as sinon.SinonStub).calledOnce).to.equal(true);
    });
  });

  describe('confirmDeposit', () => {
    it('confirms a pending deposit', async () => {
      const {service, collateralRepository} = createMockServices();
      const deposit = {
        id: 'coll-1',
        depositId: 'test-deposit',
        status: 'pending',
        metadata: {ref: 'original'},
      } as SolanaCollateral;

      (collateralRepository.findOne as sinon.SinonStub).resolves(deposit);
      (collateralRepository.updateById as sinon.SinonStub).resolves();
      (collateralRepository.findById as sinon.SinonStub).resolves({
        ...deposit,
        status: 'confirmed',
        txSignature: 'tx-abc-123',
        metadata: {ref: 'original', note: 'confirmed'},
        updatedAt: new Date(),
      });

      const result = await service.confirmDeposit('test-deposit', {
        txSignature: 'tx-abc-123',
        metadata: {note: 'confirmed'},
      });

      expect(result.status).to.equal('confirmed');
      expect(result.txSignature).to.equal('tx-abc-123');
    });

    it('rejects confirm when deposit not found', async () => {
      const {service, collateralRepository} = createMockServices();

      (collateralRepository.findOne as sinon.SinonStub).resolves(null);

      await expect(
        service.confirmDeposit('nonexistent', {txSignature: 'tx-abc'}),
      ).to.be.rejectedWith(/not found/);
    });

    it('rejects confirm when deposit is not pending', async () => {
      const {service, collateralRepository} = createMockServices();
      const deposit = {
        id: 'coll-1',
        depositId: 'test-deposit',
        status: 'confirmed',
      } as SolanaCollateral;

      (collateralRepository.findOne as sinon.SinonStub).resolves(deposit);

      await expect(
        service.confirmDeposit('test-deposit', {txSignature: 'tx-abc'}),
      ).to.be.rejectedWith(/cannot confirm/i);
    });

    it('rejects confirm with empty txSignature', async () => {
      const {service} = createMockServices();

      await expect(
        service.confirmDeposit('test-deposit', {txSignature: ''}),
      ).to.be.rejectedWith(/txSignature is required/);
    });

    it('rejects confirm with empty depositId', async () => {
      const {service} = createMockServices();

      await expect(
        service.confirmDeposit('', {txSignature: 'tx-abc'}),
      ).to.be.rejectedWith(/depositId is required/);
    });
  });

  describe('releaseCollateral', () => {
    it('releases all confirmed deposits for a campaign', async () => {
      const {service, collateralRepository} = createMockServices();
      const deposits = [
        {id: 'coll-1', campaignId: 'camp-1', status: 'confirmed'} as SolanaCollateral,
        {id: 'coll-2', campaignId: 'camp-1', status: 'confirmed'} as SolanaCollateral,
      ];

      (collateralRepository.find as sinon.SinonStub).resolves(deposits);
      (collateralRepository.updateById as sinon.SinonStub).resolves();

      const releasedCount = await service.releaseCollateral('camp-1');

      expect(releasedCount).to.equal(2);
      expect((collateralRepository.updateById as sinon.SinonStub).calledTwice).to.equal(true);
      expect(
        (collateralRepository.updateById as sinon.SinonStub).calledWith(
          'coll-1',
          sinon.match({status: 'released'}),
        ),
      ).to.equal(true);
      expect(
        (collateralRepository.updateById as sinon.SinonStub).calledWith(
          'coll-2',
          sinon.match({status: 'released'}),
        ),
      ).to.equal(true);
    });

    it('rejects release when no confirmed deposits exist', async () => {
      const {service, collateralRepository} = createMockServices();

      (collateralRepository.find as sinon.SinonStub).resolves([]);

      await expect(
        service.releaseCollateral('camp-empty'),
      ).to.be.rejectedWith(/no confirmed collateral/i);
    });

    it('rejects release with empty campaignId', async () => {
      const {service} = createMockServices();

      await expect(
        service.releaseCollateral(''),
      ).to.be.rejectedWith(/campaignId is required/);
    });
  });
});
