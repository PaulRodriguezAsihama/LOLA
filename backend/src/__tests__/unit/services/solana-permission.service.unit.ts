import {expect, sinon} from '@loopback/testlab';
import {HttpErrors} from '@loopback/rest';
import {SolanaPermissionService, SOLANA_OPERATIONS, SolanaOperation} from '../../../services/solana-permission.service';
import {PlatformRegistryRepository} from '../../../repositories';

describe('SolanaPermissionService (unit)', () => {
  function createMockPlatformRegistryRepository() {
    return {
      findOne: sinon.stub(),
    } as unknown as PlatformRegistryRepository;
  }

  function createService(repo: PlatformRegistryRepository) {
    return new SolanaPermissionService(repo);
  }

  describe('assertRole', () => {
    it('allows authorized role for an operation', () => {
      const service = createService(createMockPlatformRegistryRepository());
      expect(() => service.assertRole(
        SOLANA_OPERATIONS.CAMPAIGN_CREATE,
        'ADM',
      )).to.not.throw();
    });

    it('allows SUPER role for all operations', () => {
      const service = createService(createMockPlatformRegistryRepository());
      const operations: SolanaOperation[] = [
        SOLANA_OPERATIONS.PLATFORM_INITIALIZE,
        SOLANA_OPERATIONS.POLICY_CREATE,
        SOLANA_OPERATIONS.PROJECT_CREATE,
        SOLANA_OPERATIONS.CAMPAIGN_CREATE,
        SOLANA_OPERATIONS.CAMPAIGN_INVEST,
        SOLANA_OPERATIONS.INVESTOR_CLAIM_RETURN,
      ];

      for (const op of operations) {
        expect(() => service.assertRole(op, 'SUPER')).to.not.throw();
      }
    });

    it('rejects unauthorized role', () => {
      const service = createService(createMockPlatformRegistryRepository());

      expect(() => service.assertRole(
        SOLANA_OPERATIONS.PLATFORM_INITIALIZE,
        'USER',
      )).to.throw(/not authorized to perform/i);
    });

    it('rejects empty operation', () => {
      const service = createService(createMockPlatformRegistryRepository());

      expect(() => service.assertRole('' as SolanaOperation, 'SUPER'))
        .to.throw(/no role mapping/i);
    });

    it('allows ADM role for platform:register_template', () => {
      const service = createService(createMockPlatformRegistryRepository());
      expect(() => service.assertRole(
        SOLANA_OPERATIONS.PLATFORM_REGISTER_TEMPLATE,
        'ADM',
      )).to.not.throw();
    });

    it('rejects ADM role for policy:create (SUPER only)', () => {
      const service = createService(createMockPlatformRegistryRepository());

      expect(() => service.assertRole(
        SOLANA_OPERATIONS.POLICY_CREATE,
        'ADM',
      )).to.throw(/not authorized/i);
    });

    it('allows USER role for investor:claim_return', () => {
      const service = createService(createMockPlatformRegistryRepository());
      expect(() => service.assertRole(
        SOLANA_OPERATIONS.INVESTOR_CLAIM_RETURN,
        'USER',
      )).to.not.throw();
    });
  });

  describe('assertPlatformActive', () => {
    it('returns null when no platform registry exists (pre-init)', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves(null);

      const result = await service.assertPlatformActive();
      expect(result).to.be.null();
    });

    it('returns registry when platform is active', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      const registry = {
        platformState: 'active',
        governanceAuthority: 'GovWallet123',
      };

      (repo.findOne as sinon.SinonStub).resolves(registry);

      const result = await service.assertPlatformActive();
      expect(result).to.deepEqual(registry);
    });

    it('throws FailedDependency when platform is paused', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves({
        platformState: 'paused',
      });

      await expect(service.assertPlatformActive()).to.be.rejectedWith(
        HttpErrors.FailedDependency,
        /paused/i,
      );
    });

    it('throws FailedDependency when platform is in maintenance', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves({
        platformState: 'maintenance',
      });

      await expect(service.assertPlatformActive()).to.be.rejectedWith(
        HttpErrors.FailedDependency,
        /maintenance/i,
      );
    });
  });

  describe('assertGovernanceAuthority', () => {
    it('passes when caller matches governance authority', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves({
        platformState: 'active',
        governanceAuthority: 'GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ',
      });

      await service.assertGovernanceAuthority('GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ');
    });

    it('throws Forbidden when caller does not match', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves({
        platformState: 'active',
        governanceAuthority: 'GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ',
      });

      await expect(service.assertGovernanceAuthority('Jnv222222222222222222222222222222222222222'))
        .to.be.rejectedWith(HttpErrors.Forbidden, /not the registered governance authority/i);
    });

    it('throws FailedDependency when registry not initialized', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves(null);

      await expect(service.assertGovernanceAuthority('GovWallet123'))
        .to.be.rejectedWith(HttpErrors.FailedDependency, /not initialized/i);
    });
  });

  describe('assertOperationsAuthority', () => {
    it('passes when caller matches operations authority', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves({
        platformState: 'active',
        operationsAuthority: 'Jnv222222222222222222222222222222222222222',
      });

      await service.assertOperationsAuthority('Jnv222222222222222222222222222222222222222');
    });

    it('throws Forbidden when caller does not match', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves({
        platformState: 'active',
        operationsAuthority: 'Jnv222222222222222222222222222222222222222',
      });

      await expect(service.assertOperationsAuthority('GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ'))
        .to.be.rejectedWith(HttpErrors.Forbidden, /not the registered operations authority/i);
    });
  });

  describe('assertTreasuryAuthority', () => {
    it('passes when caller matches treasury authority', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves({
        platformState: 'active',
        treasuryAuthority: 'GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ',
      });

      await service.assertTreasuryAuthority('GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ');
    });

    it('throws Forbidden when caller does not match', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves({
        platformState: 'active',
        treasuryAuthority: 'GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ',
      });

      await expect(service.assertTreasuryAuthority('Jnv222222222222222222222222222222222222222'))
        .to.be.rejectedWith(HttpErrors.Forbidden, /not the registered treasury authority/i);
    });
  });

  describe('assertCanOperate', () => {
    it('allows operation when platform is active and role is authorized', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves({
        platformState: 'active',
      });

      await service.assertCanOperate(SOLANA_OPERATIONS.CAMPAIGN_CREATE, 'ADM');
    });

    it('throws Forbidden when role not authorized', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves({
        platformState: 'active',
      });

      await expect(service.assertCanOperate(SOLANA_OPERATIONS.PLATFORM_INITIALIZE, 'USER'))
        .to.be.rejectedWith(HttpErrors.Forbidden);
    });

    it('skips platform-active check for read operations (investor:claim_return)', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves({
        platformState: 'paused',
      });

      // claim_return is a read operation, should not check platform state
      await service.assertCanOperate(SOLANA_OPERATIONS.INVESTOR_CLAIM_RETURN, 'USER');
    });

    it('skips platform-active check for read operations (investor:redeem)', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves({
        platformState: 'paused',
      });

      await service.assertCanOperate(SOLANA_OPERATIONS.INVESTOR_REDEEM, 'USER');
    });

    it('checks platform-active for non-read operations', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves({
        platformState: 'paused',
      });

      await expect(service.assertCanOperate(SOLANA_OPERATIONS.CAMPAIGN_CREATE, 'ADM'))
        .to.be.rejectedWith(HttpErrors.FailedDependency, /paused/i);
    });
  });

  describe('validateWalletAddress', () => {
    it('passes for a valid 32-char base58 address', () => {
      const service = createService(createMockPlatformRegistryRepository());
      const validWallet = 'GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ';
      expect(() => service.validateWalletAddress(validWallet)).to.not.throw();
    });

    it('passes for a valid 44-char base58 address', () => {
      const service = createService(createMockPlatformRegistryRepository());
      const validWallet = '111111111111111111111111111111111111111111'; // 44 chars, all 1s
      expect(() => service.validateWalletAddress(validWallet)).to.not.throw();
    });

    it('throws BadRequest when wallet is empty', () => {
      const service = createService(createMockPlatformRegistryRepository());

      expect(() => service.validateWalletAddress('')).to.throw(HttpErrors.BadRequest, /required/i);
    });

    it('throws BadRequest when wallet is whitespace only', () => {
      const service = createService(createMockPlatformRegistryRepository());

      expect(() => service.validateWalletAddress('   ')).to.throw(HttpErrors.BadRequest, /required/i);
    });

    it('throws BadRequest when address is too short', () => {
      const service = createService(createMockPlatformRegistryRepository());

      expect(() => service.validateWalletAddress('short')).to.throw(HttpErrors.BadRequest, /length/i);
    });

    it('throws BadRequest when address contains invalid base58 chars', () => {
      const service = createService(createMockPlatformRegistryRepository());
      // 34 chars, contains invalid base58 chars: 0, O, I, l
      const invalidWallet = '0OIlGThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFn';

      expect(() => service.validateWalletAddress(invalidWallet)).to.throw(HttpErrors.BadRequest, /format/i);
    });
  });

  describe('assertWalletAuthority', () => {
    it('delegates to assertGovernanceAuthority for governance operations', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves({
        platformState: 'active',
        governanceAuthority: 'GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ',
      });

      await service.assertWalletAuthority(SOLANA_OPERATIONS.PLATFORM_INITIALIZE, 'GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ');
    });

    it('delegates to assertTreasuryAuthority for treasury operations', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves({
        platformState: 'active',
        treasuryAuthority: 'GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ',
      });

      await service.assertWalletAuthority(SOLANA_OPERATIONS.CAMPAIGN_DEPOSIT_COLLATERAL, 'GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ');
    });

    it('delegates to assertOperationsAuthority for other operations', async () => {
      const repo = createMockPlatformRegistryRepository();
      const service = createService(repo);

      (repo.findOne as sinon.SinonStub).resolves({
        platformState: 'active',
        operationsAuthority: 'Jnv222222222222222222222222222222222222222',
      });

      await service.assertWalletAuthority(SOLANA_OPERATIONS.CAMPAIGN_CREATE, 'Jnv222222222222222222222222222222222222222');
    });

    it('validates wallet address format before checking authority', async () => {
      const service = createService(createMockPlatformRegistryRepository());

      await expect(
        service.assertWalletAuthority(SOLANA_OPERATIONS.CAMPAIGN_CREATE, 'short'),
      ).to.be.rejectedWith(HttpErrors.BadRequest, /length/i);
    });
  });
});
