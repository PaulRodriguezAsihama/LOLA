import {expect, sinon} from '@loopback/testlab';
import {SolanaTx} from '../../../models/solana-tx.model';
import {SolanaTxRepository} from '../../../repositories/solana-tx.repository';
import {SolanaTxService} from '../../../services/solana-tx.service';
import {SolanaPdaService} from '../../../services/solana-pda.service';

describe('SolanaTxService (unit)', () => {
  function createMockServices() {
    const pdaService = new SolanaPdaService();
    const txRepository = {
      findOne: sinon.stub(),
      create: sinon.stub(),
      find: sinon.stub(),
      findById: sinon.stub(),
      updateById: sinon.stub(),
    } as unknown as SolanaTxRepository;

    const service = new SolanaTxService(txRepository, pdaService);
    return {service, txRepository, pdaService};
  }

  const validSubmitInput = {
    type: 'invest' as const,
    referenceType: 'campaign',
    referenceId: 'camp-abc-123',
    maxAttempts: 3,
    metadata: {source: 'web-ui'},
  };

  describe('submit', () => {
    it('creates a pending transaction record', async () => {
      const {service, txRepository, pdaService} = createMockServices();

      // No existing transaction
      (txRepository.findOne as sinon.SinonStub).resolves(null);

      const expectedTxId = pdaService.deriveDeterministicId(
        'solana-tx',
        ['invest', 'campaign', 'camp-abc-123'],
      );

      const createdTx = {
        id: 'tx-uuid-1',
        txId: expectedTxId,
        type: 'invest',
        referenceType: 'campaign',
        referenceId: 'camp-abc-123',
        status: 'pending',
        attempts: 0,
        maxAttempts: 3,
        metadata: {source: 'web-ui'},
        createdAt: new Date(),
        updatedAt: new Date(),
      } as SolanaTx;

      (txRepository.create as sinon.SinonStub).resolves(createdTx);

      const result = await service.submit(validSubmitInput);

      expect(result.txId).to.equal(expectedTxId);
      expect(result.status).to.equal('pending');
      expect(result.type).to.equal('invest');
      expect(result.referenceType).to.equal('campaign');
      expect(result.referenceId).to.equal('camp-abc-123');
      expect(result.attempts).to.equal(0);
      expect(result.maxAttempts).to.equal(3);
      expect((txRepository.create as sinon.SinonStub).calledOnce).to.equal(true);
    });

    it('rejects submit when duplicate txId exists', async () => {
      const {service, txRepository} = createMockServices();

      (txRepository.findOne as sinon.SinonStub).resolves({
        txId: 'existing-tx',
        status: 'pending',
      } as SolanaTx);

      await expect(
        service.submit(validSubmitInput),
      ).to.be.rejectedWith(/already exists/);
    });

    it('rejects empty type', async () => {
      const {service} = createMockServices();

      await expect(
        service.submit({...validSubmitInput, type: '' as never}),
      ).to.be.rejectedWith(/Transaction type is required/);
    });

    it('rejects invalid type', async () => {
      const {service} = createMockServices();

      await expect(
        service.submit({...validSubmitInput, type: 'invalid_type' as never}),
      ).to.be.rejectedWith(/Invalid transaction type/);
    });

    it('rejects empty referenceType', async () => {
      const {service} = createMockServices();

      await expect(
        service.submit({...validSubmitInput, referenceType: ''}),
      ).to.be.rejectedWith(/referenceType is required/);
    });

    it('rejects empty referenceId', async () => {
      const {service} = createMockServices();

      await expect(
        service.submit({...validSubmitInput, referenceId: ''}),
      ).to.be.rejectedWith(/referenceId is required/);
    });

    it('rejects maxAttempts below 1', async () => {
      const {service} = createMockServices();

      await expect(
        service.submit({...validSubmitInput, maxAttempts: 0}),
      ).to.be.rejectedWith(/maxAttempts must be between 1 and 10/);
    });

    it('rejects maxAttempts above 10', async () => {
      const {service} = createMockServices();

      await expect(
        service.submit({...validSubmitInput, maxAttempts: 11}),
      ).to.be.rejectedWith(/maxAttempts must be between 1 and 10/);
    });

    it('uses default maxAttempts of 3 when not provided', async () => {
      const {service, txRepository} = createMockServices();

      (txRepository.findOne as sinon.SinonStub).resolves(null);
      (txRepository.create as sinon.SinonStub).resolves({
        txId: 'test',
        status: 'pending',
        attempts: 0,
        maxAttempts: 3,
      } as SolanaTx);

      const result = await service.submit({
        type: 'invest',
        referenceType: 'campaign',
        referenceId: 'camp-def',
      });

      expect(result.maxAttempts).to.equal(3);
    });
  });

  describe('confirm', () => {
    const validConfirmInput = {
      signature: '5KkNc9P5q3zqF1xGHLJkYzQdPvZJ6bKZoYW7gWxRQTKxjqF1xGHLJkYzQdPvZ',
      slot: 123_456_789,
      metadata: {confirmedBy: 'worker'},
    };

    it('confirms a pending transaction with signature and slot', async () => {
      const {service, txRepository} = createMockServices();
      const tx = {
        id: 'tx-uuid-1',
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
        signature: validConfirmInput.signature,
        slot: validConfirmInput.slot,
        attempts: 1,
        metadata: {confirmedBy: 'worker'},
        updatedAt: new Date(),
      });

      const result = await service.confirm('test-tx', validConfirmInput);

      expect(result.status).to.equal('confirmed');
      expect(result.signature).to.equal(validConfirmInput.signature);
      expect(result.slot).to.equal(123_456_789);
    });

    it('rejects confirm when transaction not found', async () => {
      const {service, txRepository} = createMockServices();

      (txRepository.findOne as sinon.SinonStub).resolves(null);

      await expect(
        service.confirm('nonexistent', validConfirmInput),
      ).to.be.rejectedWith(/not found/);
    });

    it('rejects confirm when transaction is not pending', async () => {
      const {service, txRepository} = createMockServices();
      const tx = {
        id: 'tx-uuid-1',
        txId: 'test-tx',
        status: 'confirmed',
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);

      await expect(
        service.confirm('test-tx', validConfirmInput),
      ).to.be.rejectedWith(/cannot confirm/i);
    });

    it('rejects confirm with empty signature', async () => {
      const {service} = createMockServices();

      await expect(
        service.confirm('test-tx', {signature: ''}),
      ).to.be.rejectedWith(/signature is required/);
    });

    it('rejects confirm with empty txId', async () => {
      const {service} = createMockServices();

      await expect(
        service.confirm('', validConfirmInput),
      ).to.be.rejectedWith(/txId is required/);
    });

    it('rejects confirm when signature already used by another tx', async () => {
      const {service, txRepository} = createMockServices();
      const tx = {
        id: 'tx-uuid-1',
        txId: 'test-tx',
        status: 'pending',
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub)
        .onFirstCall().resolves(tx) // First call: find by txId
        .onSecondCall().resolves({txId: 'other-tx', signature: validConfirmInput.signature} as SolanaTx); // Second call: find by signature

      await expect(
        service.confirm('test-tx', validConfirmInput),
      ).to.be.rejectedWith(/already associated/);
    });
  });

  describe('markFailed', () => {
    const validFailedInput = {
      errorMessage: 'Transaction simulation failed: insufficient lamports for transaction fee',
      errorType: undefined as undefined, // Let auto-classification work
      metadata: {simulationLog: 'error at instruction 0'},
    };

    it('marks a pending transaction as failed with auto-classified error', async () => {
      const {service, txRepository} = createMockServices();
      const tx = {
        id: 'tx-uuid-1',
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
        errorMessage: validFailedInput.errorMessage,
        attempts: 1,
        metadata: {simulationLog: 'error at instruction 0'},
        updatedAt: new Date(),
      });

      const result = await service.markFailed('test-tx', validFailedInput);

      expect(result.status).to.equal('failed');
      expect(result.errorType).to.equal('insufficient_funds');
      expect(result.errorMessage).to.equal(validFailedInput.errorMessage);
    });

    it('marks as failed with explicit error type', async () => {
      const {service, txRepository} = createMockServices();
      const tx = {
        id: 'tx-uuid-1',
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
        errorMessage: 'Transaction confirmation timed out',
        attempts: 1,
        updatedAt: new Date(),
      });

      const result = await service.markFailed('test-tx', {
        errorMessage: 'Transaction confirmation timed out',
        errorType: 'timeout',
      });

      expect(result.status).to.equal('failed');
      expect(result.errorType).to.equal('timeout');
    });

    it('rejects markFailed when transaction not found', async () => {
      const {service, txRepository} = createMockServices();

      (txRepository.findOne as sinon.SinonStub).resolves(null);

      await expect(
        service.markFailed('nonexistent', validFailedInput),
      ).to.be.rejectedWith(/not found/);
    });

    it('rejects markFailed when transaction is already confirmed', async () => {
      const {service, txRepository} = createMockServices();
      const tx = {
        id: 'tx-uuid-1',
        txId: 'test-tx',
        status: 'confirmed',
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);

      await expect(
        service.markFailed('test-tx', validFailedInput),
      ).to.be.rejectedWith(/already.*confirmed/);
    });

    it('rejects markFailed with empty errorMessage', async () => {
      const {service} = createMockServices();

      await expect(
        service.markFailed('test-tx', {errorMessage: ''}),
      ).to.be.rejectedWith(/errorMessage is required/);
    });

    it('rejects markFailed with empty txId', async () => {
      const {service} = createMockServices();

      await expect(
        service.markFailed('', validFailedInput),
      ).to.be.rejectedWith(/txId is required/);
    });
  });

  describe('retry', () => {
    it('resets a failed transaction to pending', async () => {
      const {service, txRepository} = createMockServices();
      const tx = {
        id: 'tx-uuid-1',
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
        attempts: 1,
        updatedAt: new Date(),
      });

      const result = await service.retry('test-tx');

      expect(result.status).to.equal('pending');
      expect(result.errorType).to.be.undefined();
      expect(result.errorMessage).to.be.undefined();
    });

    it('rejects retry when transaction not found', async () => {
      const {service, txRepository} = createMockServices();

      (txRepository.findOne as sinon.SinonStub).resolves(null);

      await expect(
        service.retry('nonexistent'),
      ).to.be.rejectedWith(/not found/);
    });

    it('rejects retry when transaction is pending', async () => {
      const {service, txRepository} = createMockServices();
      const tx = {
        id: 'tx-uuid-1',
        txId: 'test-tx',
        status: 'pending',
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);

      await expect(
        service.retry('test-tx'),
      ).to.be.rejectedWith(/Only.*failed.*dropped.*expired/);
    });

    it('rejects retry when transaction is confirmed', async () => {
      const {service, txRepository} = createMockServices();
      const tx = {
        id: 'tx-uuid-1',
        txId: 'test-tx',
        status: 'confirmed',
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);

      await expect(
        service.retry('test-tx'),
      ).to.be.rejectedWith(/Only.*failed.*dropped.*expired/);
    });

    it('rejects retry when maxAttempts exhausted', async () => {
      const {service, txRepository} = createMockServices();
      const tx = {
        id: 'tx-uuid-1',
        txId: 'test-tx',
        status: 'failed',
        errorType: 'timeout',
        attempts: 3,
        maxAttempts: 3,
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);

      await expect(
        service.retry('test-tx'),
      ).to.be.rejectedWith(/exhausted/);
    });

    it('rejects retry with empty txId', async () => {
      const {service} = createMockServices();

      await expect(
        service.retry(''),
      ).to.be.rejectedWith(/txId is required/);
    });
  });

  describe('classifyError', () => {
    it('classifies insufficient funds errors', () => {
      const {service} = createMockServices();

      expect(service.classifyError('insufficient lamports')).to.equal('insufficient_funds');
      expect(service.classifyError('Attempt to debit')).to.equal('insufficient_funds');
      expect(service.classifyError('insufficient funds for fee')).to.equal('insufficient_funds');
    });

    it('classifies slot skipped errors', () => {
      const {service} = createMockServices();

      expect(service.classifyError('slot skipped')).to.equal('slot_skipped');
      expect(service.classifyError('blockhash not found')).to.equal('slot_skipped');
    });

    it('classifies blockhash expired errors', () => {
      const {service} = createMockServices();

      expect(service.classifyError('blockhash expired')).to.equal('blockhash_expired');
      expect(service.classifyError('block height exceeded')).to.equal('blockhash_expired');
    });

    it('classifies simulation errors', () => {
      const {service} = createMockServices();

      expect(service.classifyError('Transaction simulation failed')).to.equal('simulation_error');
      expect(service.classifyError('would result in an error')).to.equal('simulation_error');
    });

    it('classifies account not found errors', () => {
      const {service} = createMockServices();

      expect(service.classifyError('account not found')).to.equal('account_not_found');
      expect(service.classifyError('account does not exist')).to.equal('account_not_found');
    });

    it('classifies invalid instruction errors', () => {
      const {service} = createMockServices();

      expect(service.classifyError('Anchor Error')).to.equal('invalid_instruction');
      expect(service.classifyError('custom program error')).to.equal('invalid_instruction');
      expect(service.classifyError('invalid instruction')).to.equal('invalid_instruction');
    });

    it('classifies account in use errors', () => {
      const {service} = createMockServices();

      expect(service.classifyError('account in use')).to.equal('account_in_use');
      expect(service.classifyError('account busy')).to.equal('account_in_use');
    });

    it('classifies timeout errors', () => {
      const {service} = createMockServices();

      expect(service.classifyError('timed out')).to.equal('timeout');
      expect(service.classifyError('could not confirm')).to.equal('timeout');
    });

    it('classifies unknown errors as unknown', () => {
      const {service} = createMockServices();

      expect(service.classifyError('some random error')).to.equal('unknown');
      expect(service.classifyError('')).to.equal('unknown');
    });
  });

  describe('getByTxId', () => {
    it('returns transaction when found', async () => {
      const {service, txRepository} = createMockServices();
      const tx = {
        txId: 'test-tx',
        type: 'invest',
        status: 'confirmed',
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);

      const result = await service.getByTxId('test-tx');

      expect(result).to.not.be.null();
      expect(result!.txId).to.equal('test-tx');
    });

    it('returns null when not found', async () => {
      const {service, txRepository} = createMockServices();

      (txRepository.findOne as sinon.SinonStub).resolves(null);

      const result = await service.getByTxId('nonexistent');

      expect(result).to.be.null();
    });

    it('rejects empty txId', async () => {
      const {service} = createMockServices();

      await expect(
        service.getByTxId(''),
      ).to.be.rejectedWith(/txId is required/);
    });
  });

  describe('getBySignature', () => {
    it('returns transaction when signature found', async () => {
      const {service, txRepository} = createMockServices();
      const tx = {
        signature: 'abc123',
        status: 'confirmed',
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);

      const result = await service.getBySignature('abc123');

      expect(result).to.not.be.null();
      expect(result!.signature).to.equal('abc123');
    });

    it('returns null when signature not found', async () => {
      const {service, txRepository} = createMockServices();

      (txRepository.findOne as sinon.SinonStub).resolves(null);

      const result = await service.getBySignature('nonexistent');

      expect(result).to.be.null();
    });

    it('rejects empty signature', async () => {
      const {service} = createMockServices();

      await expect(
        service.getBySignature(''),
      ).to.be.rejectedWith(/signature is required/);
    });
  });

  describe('getByReference', () => {
    it('returns transactions for a given reference', async () => {
      const {service, txRepository} = createMockServices();
      const txs = [
        {txId: 'tx-1', referenceType: 'campaign', referenceId: 'camp-1'} as SolanaTx,
        {txId: 'tx-2', referenceType: 'campaign', referenceId: 'camp-1'} as SolanaTx,
      ];

      (txRepository.find as sinon.SinonStub).resolves(txs);

      const result = await service.getByReference('campaign', 'camp-1');

      expect(result.length).to.equal(2);
      expect(result.every(t => t.referenceId === 'camp-1')).to.equal(true);
    });

    it('returns empty array when no transactions exist', async () => {
      const {service, txRepository} = createMockServices();

      (txRepository.find as sinon.SinonStub).resolves([]);

      const result = await service.getByReference('campaign', 'empty-camp');

      expect(result.length).to.equal(0);
    });

    it('rejects empty referenceType', async () => {
      const {service} = createMockServices();

      await expect(
        service.getByReference('', 'camp-1'),
      ).to.be.rejectedWith(/referenceType is required/);
    });

    it('rejects empty referenceId', async () => {
      const {service} = createMockServices();

      await expect(
        service.getByReference('campaign', ''),
      ).to.be.rejectedWith(/referenceId is required/);
    });
  });

  describe('getPendingTransactions', () => {
    it('returns pending transactions ordered by creation', async () => {
      const {service, txRepository} = createMockServices();
      const txs = [
        {txId: 'tx-1', status: 'pending'} as SolanaTx,
        {txId: 'tx-2', status: 'pending'} as SolanaTx,
      ];

      (txRepository.find as sinon.SinonStub).resolves(txs);

      const result = await service.getPendingTransactions();

      expect(result.length).to.equal(2);
      expect(result.every(t => t.status === 'pending')).to.equal(true);
    });
  });

  describe('getRetryableTransactions', () => {
    it('returns retryable transactions', async () => {
      const {service, txRepository} = createMockServices();
      const txs = [
        {txId: 'tx-1', status: 'failed', attempts: 1} as SolanaTx,
        {txId: 'tx-2', status: 'dropped', attempts: 0} as SolanaTx,
      ];

      (txRepository.find as sinon.SinonStub).resolves(txs);

      const result = await service.getRetryableTransactions();

      expect(result.length).to.equal(2);
    });

    it('filters out transactions that exhausted maxAttempts', async () => {
      const {service, txRepository} = createMockServices();
      const txs = [
        {txId: 'tx-1', status: 'failed', attempts: 1, maxAttempts: 3} as SolanaTx,
        {txId: 'tx-2', status: 'failed', attempts: 3, maxAttempts: 3} as SolanaTx,
        {txId: 'tx-3', status: 'expired', attempts: 2, maxAttempts: 5} as SolanaTx,
      ];

      (txRepository.find as sinon.SinonStub).resolves(txs);

      const result = await service.getRetryableTransactions();

      expect(result.map(tx => tx.txId)).to.deepEqual(['tx-1', 'tx-3']);
    });
  });

  describe('findAll', () => {
    it('returns all transactions ordered by creation date', async () => {
      const {service, txRepository} = createMockServices();
      const txs = [
        {txId: 'tx-1'} as SolanaTx,
        {txId: 'tx-2'} as SolanaTx,
      ];

      (txRepository.find as sinon.SinonStub).resolves(txs);

      const result = await service.findAll();

      expect(result.length).to.equal(2);
      expect((txRepository.find as sinon.SinonStub).calledOnce).to.equal(true);
    });
  });

  describe('getStatusSummary', () => {
    it('returns summary with canRetry true when retryable', async () => {
      const {service, txRepository} = createMockServices();
      const tx = {
        txId: 'test-tx',
        status: 'failed',
        attempts: 1,
        maxAttempts: 3,
        errorType: 'timeout',
        errorMessage: 'timed out',
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);

      const summary = await service.getStatusSummary('test-tx');

      expect(summary.txId).to.equal('test-tx');
      expect(summary.status).to.equal('failed');
      expect(summary.canRetry).to.equal(true);
      expect(summary.attempts).to.equal(1);
      expect(summary.maxAttempts).to.equal(3);
      expect(summary.errorType).to.equal('timeout');
    });

    it('returns summary with canRetry false when maxAttempts reached', async () => {
      const {service, txRepository} = createMockServices();
      const tx = {
        txId: 'test-tx',
        status: 'failed',
        attempts: 3,
        maxAttempts: 3,
        errorType: 'timeout',
        errorMessage: 'timed out',
      } as SolanaTx;

      (txRepository.findOne as sinon.SinonStub).resolves(tx);

      const summary = await service.getStatusSummary('test-tx');

      expect(summary.canRetry).to.equal(false);
    });

    it('rejects summary when tx not found', async () => {
      const {service, txRepository} = createMockServices();

      (txRepository.findOne as sinon.SinonStub).resolves(null);

      await expect(
        service.getStatusSummary('nonexistent'),
      ).to.be.rejectedWith(/not found/);
    });
  });
});
