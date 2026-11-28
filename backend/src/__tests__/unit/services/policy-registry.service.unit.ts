import {expect, sinon} from '@loopback/testlab';
import {PolicyRegistry} from '../../../models';
import {PolicyRegistryRepository} from '../../../repositories';
import {PolicyRegistryService} from '../../../services';

describe('PolicyRegistryService (unit)', () => {
  function createMockRepository(findOneStub?: sinon.SinonStub) {
    return {
      findOne: findOneStub ?? sinon.stub(),
      create: sinon.stub(),
      find: sinon.stub(),
      updateById: sinon.stub(),
    } as unknown as PolicyRegistryRepository;
  }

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

  describe('create', () => {
    it('creates first version when policy does not exist', async () => {
      const repo = createMockRepository();
      (repo.findOne as sinon.SinonStub).resolves(null);
      (repo.create as sinon.SinonStub).resolves({
        policyId: 'funding_policy',
        version: 1,
        name: 'Funding Policy',
        policyType: 'funding',
        rules: {softCapBps: 8000, hardCapBps: 10000},
        status: 'active',
      } as PolicyRegistry);

      const service = new PolicyRegistryService(repo, createMockPermissionService() as any);
      const result = await service.create({
        policyId: 'funding_policy',
        name: 'Funding Policy',
        policyType: 'funding',
        rules: {softCapBps: 8000, hardCapBps: 10000},
      });

      expect(result.version).to.equal(1);
      expect(result.policyId).to.equal('funding_policy');
    });

    it('rejects creation when policy id already exists', async () => {
      const repo = createMockRepository();
      (repo.findOne as sinon.SinonStub).resolves({
        policyId: 'funding_policy',
        version: 1,
      } as PolicyRegistry);

      const service = new PolicyRegistryService(repo, createMockPermissionService() as any);

      await expect(service.create({
        policyId: 'funding_policy',
        name: 'Funding Policy',
        policyType: 'funding',
        rules: {},
      })).to.be.rejectedWith(/already exists/);
    });

    it('rejects invalid policy type', async () => {
      const repo = createMockRepository();
      const service = new PolicyRegistryService(repo, createMockPermissionService() as any);

      await expect(service.create({
        policyId: 'bad_policy',
        name: 'Bad',
        policyType: 'invalid_type' as never,
        rules: {},
      })).to.be.rejectedWith(/Invalid policy type/);
    });
  });

  describe('createVersion', () => {
    it('increments version number', async () => {
      const repo = createMockRepository();
      (repo.findOne as sinon.SinonStub).resolves({
        policyId: 'funding_policy',
        version: 1,
        name: 'Funding Policy',
        policyType: 'funding',
      } as PolicyRegistry);
      (repo.create as sinon.SinonStub).resolves({
        policyId: 'funding_policy',
        version: 2,
        name: 'Funding Policy',
        policyType: 'funding',
        rules: {softCapBps: 9000, hardCapBps: 10000},
        status: 'active',
      } as PolicyRegistry);

      const service = new PolicyRegistryService(repo, createMockPermissionService() as any);
      const result = await service.createVersion('funding_policy', {
        rules: {softCapBps: 9000, hardCapBps: 10000},
      });

      expect(result.version).to.equal(2);
    });

    it('rejects when policy does not exist', async () => {
      const repo = createMockRepository();
      (repo.findOne as sinon.SinonStub).resolves(null);

      const service = new PolicyRegistryService(repo, createMockPermissionService() as any);

      await expect(service.createVersion('nonexistent', {rules: {}}))
        .to.be.rejectedWith(/not found/);
    });
  });

  describe('listLatestPerType', () => {
    it('returns only the latest version per policy id', async () => {
      const repo = createMockRepository();
      (repo.find as sinon.SinonStub).resolves([
        {policyId: 'funding', version: 1, policyType: 'funding'} as PolicyRegistry,
        {policyId: 'funding', version: 2, policyType: 'funding'} as PolicyRegistry,
        {policyId: 'collateral', version: 1, policyType: 'collateral'} as PolicyRegistry,
        {policyId: 'access', version: 1, policyType: 'access'} as PolicyRegistry,
      ]);

      const service = new PolicyRegistryService(repo, createMockPermissionService() as any);
      const result = await service.listLatestPerType();

      expect(result.length).to.equal(3);
    });
  });

  describe('deprecate', () => {
    it('marks version as deprecated', async () => {
      const repo = createMockRepository();
      const policy = {id: 'p1', policyId: 'funding', version: 1, status: 'active'} as PolicyRegistry;
      (repo.findOne as sinon.SinonStub).resolves(policy);
      (repo.find as sinon.SinonStub).resolves([{id: 'p1', policyId: 'funding', version: 1, status: 'active'}, {id: 'p2', policyId: 'funding', version: 2, status: 'active'}]);
      (repo.updateById as sinon.SinonStub).resolves();

      const service = new PolicyRegistryService(repo, createMockPermissionService() as any);
      await service.deprecate('funding', 1);

      expect((repo.updateById as sinon.SinonStub).calledWith('p1', sinon.match({status: 'deprecated'}))).to.equal(true);
    });

    it('rejects deprecation of already deprecated version', async () => {
      const repo = createMockRepository();
      const policy = {id: 'p1', policyId: 'funding', version: 1, status: 'deprecated'} as PolicyRegistry;
      (repo.findOne as sinon.SinonStub).resolves(policy);

      const service = new PolicyRegistryService(repo, createMockPermissionService() as any);

      await expect(service.deprecate('funding', 1)).to.be.rejectedWith(/already deprecated/);
    });
  });
});
