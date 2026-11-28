import {expect, sinon} from '@loopback/testlab';
import {PlatformRegistry} from '../../../models';
import {PlatformRegistryRepository} from '../../../repositories';
import {PlatformRegistryService} from '../../../services';

describe('PlatformRegistryService (unit)', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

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

  function createService(findOneResult: PlatformRegistry | null) {
    const repository = {
      findOne: sinon.stub().resolves(findOneResult),
      create: sinon.stub(),
    } as unknown as PlatformRegistryRepository;

    const service = new PlatformRegistryService(repository, createMockPermissionService() as any);
    return {service, repository};
  }

  it('creates the registry with defaults when none exists', async () => {
    const {service, repository} = createService(null);
    const createdRegistry = {
      id: 'reg-1',
      platformId: 'cattle-token-platform',
      governanceAuthority: 'gov-wallet',
      operationsAuthority: 'ops-wallet',
      treasuryAuthority: 'treasury-wallet',
      defaultTokenProgram: 'token-2022',
      defaultCollateralMint: 'usdt',
      defaultSoftCapBps: 8000,
      defaultHardCapBps: 10000,
      defaultInvestmentMode: 'public',
      defaultFailPolicy: 'refund',
      platformState: 'active',
      policyVersion: 1,
      createdAt: now,
      updatedAt: now,
    } as PlatformRegistry;
    (repository.create as sinon.SinonStub).resolves(createdRegistry);

    const result = await service.initialize({
      governanceAuthority: 'gov-wallet',
      operationsAuthority: 'ops-wallet',
      treasuryAuthority: 'treasury-wallet',
    });

    expect(result.id).to.equal('reg-1');
    expect((repository.create as sinon.SinonStub).calledOnce).to.equal(true);
  });

  it('rejects re-initialization when platform already exists', async () => {
    const existingRegistry = {
      id: 'reg-existing',
      platformId: 'cattle-token-platform',
      governanceAuthority: 'gov-wallet',
      operationsAuthority: 'ops-wallet',
      treasuryAuthority: 'treasury-wallet',
      defaultTokenProgram: 'token-2022',
      defaultCollateralMint: 'usdt',
      defaultSoftCapBps: 8000,
      defaultHardCapBps: 10000,
      defaultInvestmentMode: 'public',
      defaultFailPolicy: 'refund',
      platformState: 'active',
      policyVersion: 1,
      createdAt: now,
      updatedAt: now,
    } as PlatformRegistry;
    const {service, repository} = createService(existingRegistry);

    await expect(service.initialize({
      governanceAuthority: 'other-gov-wallet',
      operationsAuthority: 'other-ops-wallet',
      treasuryAuthority: 'other-treasury-wallet',
    })).to.be.rejectedWith(/already initialized|already exists/i);
  });

  it('throws when bps exceeds allowed range', async () => {
    const {service} = createService(null);

    await expect(service.initialize({
      governanceAuthority: 'gov-wallet',
      operationsAuthority: 'ops-wallet',
      treasuryAuthority: 'treasury-wallet',
      defaultSoftCapBps: 12000,
    })).to.be.rejected();
  });
});
