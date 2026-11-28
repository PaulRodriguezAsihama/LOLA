import {expect, sinon} from '@loopback/testlab';
import {SolanaTxService} from '../../../services/solana-tx.service';
import {SolanaPdaService} from '../../../services/solana-pda.service';
import {SolanaTxRepository} from '../../../repositories';
import {SolanaTx} from '../../../models';

describe('SolanaTxService — TransactionStateMachines (unit)', () => {
  function createMockTxRepository() {
    return {
      findOne: sinon.stub(),
      create: sinon.stub(),
      find: sinon.stub(),
      findById: sinon.stub(),
      updateById: sinon.stub(),
    } as unknown as SolanaTxRepository;
  }

  function createService() {
    const pdaService = new SolanaPdaService();
    const txRepository = createMockTxRepository();
    const service = new SolanaTxService(txRepository as any, pdaService);
    return {service, txRepository, pdaService};
  }

  describe('State Machine: submit → confirm', () => {
    it('transitions pending → confirmed on successful confirmation', async () => {
      const {service, txRepository} = createService();

      const tx = {
        id: 'tx-1',
        txId: 'test-tx',
        status: 'pending',
        attempts: 0,
        maxAttempts: 3,
        metadata: {},
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);
      (txRepository.updateById as sinon.SinonStub).resolves();
      (txRepository.findById as sinon.SinonStub).resolves({
        ...tx,
        status: 'confirmed',
        signature: 'sig-abc',
        slot: 100,
        attempts: 1,
        updatedAt: new Date(),
      });

      const result = await service.confirm('test-tx', {
        signature: 'sig-abc',
        slot: 100,
      });

      expect(result.status).to.equal('confirmed');
      expect(result.signature).to.equal('sig-abc');
      expect((txRepository.updateById as sinon.SinonStub).calledOnce).to.equal(true);
    });
  });

  describe('State Machine: submit → markFailed', () => {
    it('transitions pending → failed with auto-classified error type', async () => {
      const {service, txRepository} = createService();

      const tx = {
        id: 'tx-1',
        txId: 'test-tx',
        status: 'pending',
        attempts: 0,
        maxAttempts: 3,
        metadata: {},
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);
      (txRepository.updateById as sinon.SinonStub).resolves();
      (txRepository.findById as sinon.SinonStub).resolves({
        ...tx,
        status: 'failed',
        errorType: 'insufficient_funds',
        errorMessage: 'insufficient lamports',
        attempts: 1,
        updatedAt: new Date(),
      });

      const result = await service.markFailed('test-tx', {
        errorMessage: 'insufficient lamports for fee',
      });

      expect(result.status).to.equal('failed');
      expect(result.errorType).to.equal('insufficient_funds');
    });

    it('transitions pending → failed with explicit error type', async () => {
      const {service, txRepository} = createService();

      const tx = {
        id: 'tx-1',
        txId: 'test-tx',
        status: 'pending',
        attempts: 0,
        maxAttempts: 3,
        metadata: {},
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);
      (txRepository.updateById as sinon.SinonStub).resolves();
      (txRepository.findById as sinon.SinonStub).resolves({
        ...tx,
        status: 'failed',
        errorType: 'timeout',
        errorMessage: 'timed out',
        attempts: 1,
        updatedAt: new Date(),
      });

      const result = await service.markFailed('test-tx', {
        errorMessage: 'timed out',
        errorType: 'timeout',
      });

      expect(result.status).to.equal('failed');
      expect(result.errorType).to.equal('timeout');
    });
  });

  describe('State Machine: failed → pending (retry)', () => {
    it('transitions failed → pending on retry within attempt limit', async () => {
      const {service, txRepository} = createService();

      const tx = {
        id: 'tx-1',
        txId: 'test-tx',
        status: 'failed',
        errorType: 'timeout',
        errorMessage: 'timed out',
        attempts: 1,
        maxAttempts: 3,
        metadata: {},
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);
      (txRepository.updateById as sinon.SinonStub).resolves();
      (txRepository.findById as sinon.SinonStub).resolves({
        ...tx,
        status: 'pending',
        errorType: undefined,
        errorMessage: undefined,
        updatedAt: new Date(),
      });

      const result = await service.retry('test-tx');

      expect(result.status).to.equal('pending');
      expect(result.errorType).to.be.undefined();
      expect(result.errorMessage).to.be.undefined();
    });

    it('allows retry from dropped status', async () => {
      const {service, txRepository} = createService();

      const tx = {
        id: 'tx-1',
        txId: 'test-tx',
        status: 'dropped',
        attempts: 0,
        maxAttempts: 3,
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);
      (txRepository.updateById as sinon.SinonStub).resolves();
      (txRepository.findById as sinon.SinonStub).resolves({
        ...tx,
        status: 'pending',
        updatedAt: new Date(),
      });

      const result = await service.retry('test-tx');
      expect(result.status).to.equal('pending');
    });

    it('allows retry from expired status', async () => {
      const {service, txRepository} = createService();

      const tx = {
        id: 'tx-1',
        txId: 'test-tx',
        status: 'expired',
        attempts: 1,
        maxAttempts: 3,
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);
      (txRepository.updateById as sinon.SinonStub).resolves();
      (txRepository.findById as sinon.SinonStub).resolves({
        ...tx,
        status: 'pending',
        updatedAt: new Date(),
      });

      const result = await service.retry('test-tx');
      expect(result.status).to.equal('pending');
    });
  });

  describe('State Machine — Guard Conditions', () => {
    it('cannot confirm a confirmed transaction', async () => {
      const {service, txRepository} = createService();

      const tx = {
        id: 'tx-1',
        txId: 'test-tx',
        status: 'confirmed',
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);

      await expect(service.confirm('test-tx', {signature: 'sig'}))
        .to.be.rejectedWith(/cannot confirm/i);
    });

    it('cannot confirm a failed transaction', async () => {
      const {service, txRepository} = createService();

      const tx = {
        id: 'tx-1',
        txId: 'test-tx',
        status: 'failed',
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);

      await expect(service.confirm('test-tx', {signature: 'sig'}))
        .to.be.rejectedWith(/cannot confirm/i);
    });

    it('cannot confirm a dropped transaction', async () => {
      const {service, txRepository} = createService();

      const tx = {
        id: 'tx-1',
        txId: 'test-tx',
        status: 'dropped',
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);

      await expect(service.confirm('test-tx', {signature: 'sig'}))
        .to.be.rejectedWith(/cannot confirm/i);
    });

    it('cannot markFailed a confirmed transaction', async () => {
      const {service, txRepository} = createService();

      const tx = {
        id: 'tx-1',
        txId: 'test-tx',
        status: 'confirmed',
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);

      await expect(service.markFailed('test-tx', {errorMessage: 'error'}))
        .to.be.rejectedWith(/already.*confirmed/i);
    });

    it('cannot retry a pending transaction', async () => {
      const {service, txRepository} = createService();

      const tx = {
        id: 'tx-1',
        txId: 'test-tx',
        status: 'pending',
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);

      await expect(service.retry('test-tx'))
        .to.be.rejectedWith(/Only.*failed.*dropped.*expired/i);
    });

    it('cannot retry a confirmed transaction', async () => {
      const {service, txRepository} = createService();

      const tx = {
        id: 'tx-1',
        txId: 'test-tx',
        status: 'confirmed',
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);

      await expect(service.retry('test-tx'))
        .to.be.rejectedWith(/Only.*failed.*dropped.*expired/i);
    });

    it('cannot retry when maxAttempts is exhausted', async () => {
      const {service, txRepository} = createService();

      const tx = {
        id: 'tx-1',
        txId: 'test-tx',
        status: 'failed',
        attempts: 3,
        maxAttempts: 3,
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);

      await expect(service.retry('test-tx'))
        .to.be.rejectedWith(/exhausted/i);
    });

    it('can retry when attempts < maxAttempts', async () => {
      const {service, txRepository} = createService();

      const tx = {
        id: 'tx-1',
        txId: 'test-tx',
        status: 'failed',
        attempts: 2,
        maxAttempts: 3,
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);
      (txRepository.updateById as sinon.SinonStub).resolves();
      (txRepository.findById as sinon.SinonStub).resolves({
        ...tx,
        status: 'pending',
        updatedAt: new Date(),
      });

      const result = await service.retry('test-tx');
      expect(result.status).to.equal('pending');
    });
  });

  describe('State Machine — Deterministic ID', () => {
    it('same input produces same txId (idempotency)', () => {
      const {pdaService} = createService();

      const id1 = pdaService.deriveDeterministicId('solana-tx', ['invest', 'campaign', 'camp-1']);
      const id2 = pdaService.deriveDeterministicId('solana-tx', ['invest', 'campaign', 'camp-1']);

      expect(id1).to.equal(id2);
    });

    it('different type produces different txId', () => {
      const {pdaService} = createService();

      const investId = pdaService.deriveDeterministicId('solana-tx', ['invest', 'campaign', 'camp-1']);
      const claimId = pdaService.deriveDeterministicId('solana-tx', ['claim_return', 'campaign', 'camp-1']);

      expect(investId).to.not.equal(claimId);
    });

    it('normalizes whitespace and case', () => {
      const {pdaService} = createService();

      const id1 = pdaService.deriveDeterministicId('solana-tx', ['invest', ' campaign ', 'Camp-1']);
      const id2 = pdaService.deriveDeterministicId('solana-tx', ['invest', 'campaign', 'camp-1']);

      expect(id1).to.equal(id2);
    });
  });

  describe('Error Classification Matrix', () => {
    const {service} = createService();

    it('classifyError maps all recognized patterns', () => {
      const expectations: Array<{input: string; expected: string}> = [
        // Insufficient funds
        {input: 'insufficient funds for transaction fee', expected: 'insufficient_funds'},
        {input: 'insufficient lamports to pay for transaction', expected: 'insufficient_funds'},
        {input: 'attempt to debit', expected: 'insufficient_funds'},
        {input: '0x1: insufficient funds', expected: 'insufficient_funds'},

        // Slot skipped
        {input: 'slot skipped', expected: 'slot_skipped'},
        {input: 'block was skipped', expected: 'slot_skipped'},
        {input: 'blockhash not found', expected: 'slot_skipped'},

        // Blockhash expired
        {input: 'blockhash expired', expected: 'blockhash_expired'},
        {input: 'block height exceeded', expected: 'blockhash_expired'},
        {input: 'too many transactions', expected: 'blockhash_expired'},

        // Simulation error
        {input: 'transaction simulation failed', expected: 'simulation_error'},
        {input: 'would result in an error', expected: 'simulation_error'},

        // Account not found
        {input: 'account not found', expected: 'account_not_found'},
        {input: 'failed to find account', expected: 'account_not_found'},

        // Invalid instruction
        {input: 'invalid instruction data', expected: 'invalid_instruction'},
        {input: 'custom program error', expected: 'invalid_instruction'},
        {input: 'anchor error', expected: 'invalid_instruction'},

        // Account in use
        {input: 'account in use', expected: 'account_in_use'},
        {input: 'account busy', expected: 'account_in_use'},

        // Timeout
        {input: 'transaction timed out', expected: 'timeout'},
        {input: 'could not confirm transaction', expected: 'timeout'},
      ];

      for (const {input, expected} of expectations) {
        expect(service!.classifyError(input)).to.equal(expected);
      }
    });

    it('classifyError returns unknown for unrecognized patterns', () => {
      const {service} = createService();

      expect(service.classifyError('some random error')).to.equal('unknown');
      expect(service.classifyError('')).to.equal('unknown');
      expect(service.classifyError('   ')).to.equal('unknown');
    });
  });

  describe('getStatusSummary', () => {
    it('reports canRetry=true for failed tx within attempt limit', async () => {
      const {service, txRepository} = createService();

      (txRepository.findOne as sinon.SinonStub).resolves({
        txId: 'test-tx',
        status: 'failed',
        attempts: 1,
        maxAttempts: 3,
        errorType: 'timeout',
        errorMessage: 'timed out',
      });

      const summary = await service.getStatusSummary('test-tx');

      expect(summary.txId).to.equal('test-tx');
      expect(summary.status).to.equal('failed');
      expect(summary.canRetry).to.equal(true);
      expect(summary.attempts).to.equal(1);
      expect(summary.maxAttempts).to.equal(3);
      expect(summary.errorType).to.equal('timeout');
      expect(summary.errorMessage).to.equal('timed out');
    });

    it('reports canRetry=false when maxAttempts reached', async () => {
      const {service, txRepository} = createService();

      (txRepository.findOne as sinon.SinonStub).resolves({
        txId: 'test-tx',
        status: 'failed',
        attempts: 3,
        maxAttempts: 3,
        errorType: 'timeout',
      });

      const summary = await service.getStatusSummary('test-tx');
      expect(summary.canRetry).to.equal(false);
    });

    it('reports canRetry=false for confirmed status', async () => {
      const {service, txRepository} = createService();

      (txRepository.findOne as sinon.SinonStub).resolves({
        txId: 'test-tx',
        status: 'confirmed',
        attempts: 1,
        maxAttempts: 3,
      });

      const summary = await service.getStatusSummary('test-tx');
      expect(summary.canRetry).to.equal(false);
    });

    it('reports canRetry=false for pending status', async () => {
      const {service, txRepository} = createService();

      (txRepository.findOne as sinon.SinonStub).resolves({
        txId: 'test-tx',
        status: 'pending',
        attempts: 0,
        maxAttempts: 3,
      });

      const summary = await service.getStatusSummary('test-tx');
      expect(summary.canRetry).to.equal(false);
    });
  });

  describe('Duplicate Signature Detection', () => {
    it('rejects confirm when signature is used by another tx', async () => {
      const {service, txRepository} = createService();

      const tx = {
        id: 'tx-1',
        txId: 'test-tx',
        status: 'pending',
        attempts: 0,
        maxAttempts: 3,
        metadata: {},
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub)
        .onFirstCall().resolves(tx)
        .onSecondCall().resolves({
          txId: 'other-tx',
          signature: 'shared-sig',
        } as SolanaTx);

      await expect(
        service.confirm('test-tx', {signature: 'shared-sig'}),
      ).to.be.rejectedWith(/already associated/i);
    });
  });
});
