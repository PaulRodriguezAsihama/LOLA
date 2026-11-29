import {expect, sinon} from '@loopback/testlab';
import {SolanaProject} from '../../../models';
import {SolanaProjectRepository} from '../../../repositories';
import {SolanaPdaService, SolanaProjectService} from '../../../services';

describe('SolanaProjectService (unit)', () => {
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
    const repository = {
      findOne: sinon.stub(),
      create: sinon.stub(),
      find: sinon.stub(),
      updateById: sinon.stub(),
    } as unknown as SolanaProjectRepository;

    const service = new SolanaProjectService(repository, pdaService, createMockPermissionService() as any, createMockTxService() as any);
    return {service, repository, pdaService};
  }

  const validInput = {
    name: 'Cattle Token Project',
    symbol: 'CTP',
    supply: 1_000_000_000,
    decimals: 9,
    authority: 'wallet-abc-123',
    platformId: 'cattle-token-platform',
    metadata: {description: 'A test project'},
  };

  describe('create', () => {
    it('creates a project with deterministic PDAs when input is valid', async () => {
      const {service, repository, pdaService} = createMockServices();

      // No existing project
      (repository.findOne as sinon.SinonStub).resolves(null);

      const expectedProjectId = pdaService.deriveDeterministicId('solana-project', ['CTP', 'wallet-abc-123']);
      const expectedProjectPda = pdaService.deriveProjectPda(expectedProjectId);
      const expectedMintPda = pdaService.deriveDeterministicId('project-mint', [expectedProjectId, 'mint']);
      const expectedMetadataPda = pdaService.deriveDeterministicId('project-metadata', [expectedProjectId, 'metadata']);

      const createdProject = {
        id: 'proj-1',
        projectId: expectedProjectId,
        name: 'Cattle Token Project',
        symbol: 'CTP',
        supply: 1_000_000_000,
        decimals: 9,
        projectPda: expectedProjectPda,
        mintPda: expectedMintPda,
        metadataPda: expectedMetadataPda,
        authority: 'wallet-abc-123',
        status: 'active',
        platformId: 'cattle-token-platform',
        metadata: {description: 'A test project'},
        createdAt: new Date(),
        updatedAt: new Date(),
      } as SolanaProject;

      (repository.create as sinon.SinonStub).resolves(createdProject);

      const result = await service.create(validInput);

      expect(result.projectId).to.equal(expectedProjectId);
      expect(result.projectPda).to.equal(expectedProjectPda);
      expect(result.mintPda).to.equal(expectedMintPda);
      expect(result.metadataPda).to.equal(expectedMetadataPda);
      expect(result.symbol).to.equal('CTP');
      expect(result.status).to.equal('active');
      expect((repository.create as sinon.SinonStub).calledOnce).to.equal(true);
    });

    // projectId is derived from symbol+authority and create() is idempotent:
    // an existing project (with its on-chain tx recorded) is returned as-is.
    it('returns the existing project for the same symbol+authority (idempotent)', async () => {
      const {service, repository} = createMockServices();

      const existing = {
        projectId: 'existing-pid',
        symbol: 'CTP',
        metadata: {onChainTx: 'existing-signature'},
      } as unknown as SolanaProject;
      (repository.findOne as sinon.SinonStub).resolves(existing);

      const result = await service.create(validInput);

      expect(result).to.equal(existing);
      expect((repository.create as sinon.SinonStub).called).to.equal(false);
    });

    it('rejects empty name', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, name: ''}),
      ).to.be.rejectedWith(/name is required/);
    });

    it('rejects short name', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, name: 'A'}),
      ).to.be.rejectedWith(/at least 2 characters/);
    });

    it('rejects empty symbol', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, symbol: ''}),
      ).to.be.rejectedWith(/symbol is required/);
    });

    it('rejects invalid symbol format', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, symbol: 'TOO_LONG_SYMBOL!'}),
      ).to.be.rejectedWith(/alphanumeric/);
    });

    it('rejects non-positive supply', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, supply: 0}),
      ).to.be.rejectedWith(/positive number/);
    });

    it('rejects non-integer supply', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, supply: 100.5}),
      ).to.be.rejectedWith(/integer/);
    });

    it('rejects decimals out of range', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, decimals: 19}),
      ).to.be.rejectedWith(/between 0 and 18/);
    });

    it('rejects empty authority', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, authority: ''}),
      ).to.be.rejectedWith(/required/);
    });

    it('rejects empty platformId', async () => {
      const {service} = createMockServices();

      await expect(
        service.create({...validInput, platformId: ''}),
      ).to.be.rejectedWith(/required/);
    });
  });

  describe('getByProjectId', () => {
    it('returns project when found', async () => {
      const {service, repository} = createMockServices();
      const project = {
        projectId: 'test-pid',
        name: 'Test',
      } as SolanaProject;

      (repository.findOne as sinon.SinonStub).resolves(project);

      const result = await service.getByProjectId('test-pid');

      expect(result).to.not.be.null();
      expect(result!.projectId).to.equal('test-pid');
    });

    it('returns null when not found', async () => {
      const {service, repository} = createMockServices();

      (repository.findOne as sinon.SinonStub).resolves(null);

      const result = await service.getByProjectId('nonexistent');

      expect(result).to.be.null();
    });

    it('rejects empty projectId', async () => {
      const {service} = createMockServices();

      await expect(
        service.getByProjectId(''),
      ).to.be.rejectedWith(/required/);
    });
  });

  describe('findAll', () => {
    it('returns all projects ordered by creation date', async () => {
      const {service, repository} = createMockServices();
      const projects = [
        {projectId: 'p1'} as SolanaProject,
        {projectId: 'p2'} as SolanaProject,
      ];

      (repository.find as sinon.SinonStub).resolves(projects);

      const result = await service.findAll();

      expect(result.length).to.equal(2);
      expect((repository.find as sinon.SinonStub).calledOnce).to.equal(true);
    });
  });

  describe('updateStatus', () => {
    it('updates status when project exists and status is valid', async () => {
      const {service, repository} = createMockServices();
      const project = {
        id: 'proj-1',
        projectId: 'test-pid',
        status: 'active',
      } as SolanaProject;

      (repository.findOne as sinon.SinonStub).resolves(project);
      (repository.updateById as sinon.SinonStub).resolves();

      await service.updateStatus('test-pid', 'paused');

      expect(
        (repository.updateById as sinon.SinonStub).calledWith(
          'proj-1',
          sinon.match({status: 'paused'}),
        ),
      ).to.equal(true);
    });

    it('rejects when project does not exist', async () => {
      const {service, repository} = createMockServices();

      (repository.findOne as sinon.SinonStub).resolves(null);

      await expect(
        service.updateStatus('nonexistent', 'closed'),
      ).to.be.rejectedWith(/not found/);
    });

    it('rejects invalid status value', async () => {
      const {service} = createMockServices();

      await expect(
        service.updateStatus('test-pid', 'invalid' as never),
      ).to.be.rejectedWith(/Invalid status/);
    });
  });
});
