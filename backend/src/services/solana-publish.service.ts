import {inject, BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {HttpErrors} from '@loopback/rest';
import {Project, Campaign, Token} from '../models';
import {ProjectState} from '../enums';
import {ProjectRepository, CampaignRepository, TokenRepository} from '../repositories';
import {SolanaProjectRepository, SolanaCampaignRepository, SolanaCollateralRepository} from '../repositories';
import {SolanaPdaService} from './solana-pda.service';
import {SolanaPermissionService, SOLANA_OPERATIONS} from './solana-permission.service';
import {SolanaTxService} from './solana-tx.service';
import {SolanaAnchorClientService} from '../solana/anchor-client.service';
import {PlatformRegistryService} from './platform-registry.service';
import {PublicKey} from '@solana/web3.js';

export type PublishSolanaProjectInput = {
  legacyProjectId: string;
  project: Project;
  token: Token;
  campaign: Campaign;
  callerRole?: string;
};

@injectable({scope: BindingScope.TRANSIENT})
export class SolanaPublishService {
  constructor(
    @repository(ProjectRepository)
    private projectRepository: ProjectRepository,
    @repository(CampaignRepository)
    private campaignRepository: CampaignRepository,
    @repository(TokenRepository)
    private tokenRepository: TokenRepository,
    @repository(SolanaProjectRepository)
    private solanaProjectRepository: SolanaProjectRepository,
    @repository(SolanaCampaignRepository)
    private solanaCampaignRepository: SolanaCampaignRepository,
    @repository(SolanaCollateralRepository)
    private solanaCollateralRepository: SolanaCollateralRepository,
    @inject('services.SolanaPdaService')
    private solanaPdaService: SolanaPdaService,
    @inject('services.SolanaPermissionService')
    private solanaPermissionService: SolanaPermissionService,
    @inject('services.SolanaTxService')
    private solanaTxService: SolanaTxService,
    @inject('services.PlatformRegistryService')
    private platformRegistryService: PlatformRegistryService,
    @inject('services.SolanaAnchorClientService', {optional: true})
    private anchorClient?: SolanaAnchorClientService,
  ) {}

  async publish(input: PublishSolanaProjectInput): Promise<{projectPda: string, campaignPda: string}> {
    if (input.callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.PROJECT_CREATE,
        input.callerRole,
      );
    }
    await this.solanaPermissionService.assertPlatformActive();

    const {project, token, campaign} = input;
    const authority = project.recoveryWallet!;

    try {
      new PublicKey(authority);
    } catch {
      throw new Error('La dirección de la billetera de recaudación es inválida');
    }

    const platform = await this.platformRegistryService.getCurrent();
    const platformId = platform?.platformId ?? 'default';
    const collateralMint = platform?.defaultCollateralMint ?? process.env.SOLANA_COLLATERAL_MINT_USDT ?? '';

    const solanaProjectId = this.solanaPdaService.deriveDeterministicId(
      'solana-project',
      [input.legacyProjectId],
    );

    const solanaCampaignId = this.solanaPdaService.deriveDeterministicId(
      'solana-campaign',
      [solanaProjectId, campaign.name ?? 'default', authority],
    );

    const existingProject = await this.solanaProjectRepository.findOne({
      where: {projectId: solanaProjectId},
    });
    if (existingProject) {
      throw new Error(`Solana project with id "${solanaProjectId}" already exists`);
    }

    const existingCampaign = await this.solanaCampaignRepository.findOne({
      where: {campaignId: solanaCampaignId},
    });
    if (existingCampaign) {
      throw new Error(`Solana campaign with id "${solanaCampaignId}" already exists`);
    }

    const projectPda = this.solanaPdaService.deriveProjectPda(solanaProjectId);
    const mintPda = this.solanaPdaService.deriveMintPda(solanaProjectId);
    const metadataPda = this.solanaPdaService.deriveMetadataPda(solanaProjectId);
    const campaignPda = this.solanaPdaService.deriveCampaignPda(solanaProjectId, solanaCampaignId);
    const vaultPda = this.solanaPdaService.deriveVaultPda(solanaCampaignId);

    const decimals = token.decimalAmount ?? 9;
    const tokenPrice = token.price ?? 1;
    const uri = '';
    const collateralAmount = campaign.warranty ? Math.floor(campaign.warranty * (campaign.fundraisingGoal ?? 0) / 100) : 0;
    // Project tokens must be backed by collateral (only memecoins may use 0,
    // and they are created through /solana-campaigns, not this publisher).
    if (collateralAmount <= 0) {
      throw new HttpErrors.UnprocessableEntity(
        'El proyecto necesita una garantía (warranty) mayor a 0 sobre una meta mayor a 0 para publicarse on-chain: los tokens de proyecto requieren colateral.',
      );
    }
    const templateIdNum = project.isPermanent ? 1 : 2;

    const transaction = await this.projectRepository.dataSource.beginTransaction({
      isolationLevel: 'READ COMMITTED',
    });

    try {
      await this.solanaProjectRepository.create({
        projectId: solanaProjectId,
        name: token.name ?? project.headerTitle ?? 'Untitled',
        symbol: (token.ticker ?? '').toUpperCase(),
        supply: token.supply ?? 0,
        decimals,
        projectPda,
        mintPda,
        metadataPda,
        authority,
        status: 'active',
        platformId,
        metadata: {legacyProjectId: input.legacyProjectId},
        createdAt: new Date(),
        updatedAt: new Date(),
      }, {transaction});

      await this.solanaCampaignRepository.create({
        campaignId: solanaCampaignId,
        projectId: solanaProjectId,
        templateId: String(templateIdNum),
        name: campaign.name ?? 'Campaign',
        description: campaign.description,
        fundingGoal: campaign.fundraisingGoal ?? 0,
        minFundingGoal: campaign.minFundraisingGoal,
        startDate: new Date(campaign.startDate!),
        endDate: new Date(campaign.endDate!),
        state: 'draft',
        campaignPda,
        vaultPda,
        authority,
        platformId,
        metadata: {legacyCampaignId: campaign.id},
        createdAt: new Date(),
        updatedAt: new Date(),
      }, {transaction});

      if (this.anchorClient && collateralMint) {
        try {
          const projectSig = await this.anchorClient.createProject(
            solanaProjectId,
            token.name ?? 'Project',
            (token.ticker ?? '').toUpperCase(),
            token.supply ?? 0,
            decimals,
            authority,
            platformId,
            uri,
            tokenPrice,
            collateralMint,
          );
          await this.solanaTxService.logStateTransition({
            entityType: 'project',
            entityId: solanaProjectId,
            previousState: 'none',
            newState: 'created',
            triggeredBy: input.callerRole ?? 'system',
            triggerRole: input.callerRole ?? 'system',
            metadata: {signature: projectSig, method: 'createProject'},
          });
        } catch (error: unknown) {
          const msg = error instanceof Error ? error.message : String(error);
          console.error('[SolanaPublish] createProject failed:', msg);
        }

        try {
          const campaignSig = await this.anchorClient.createCampaign(
            solanaCampaignId,
            solanaProjectId,
            templateIdNum,
            campaign.name ?? 'Campaign',
            campaign.fundraisingGoal ?? 0,
            campaign.minFundraisingGoal ?? 0,
            Math.floor(new Date(campaign.startDate!).getTime() / 1000),
            Math.floor(new Date(campaign.endDate!).getTime() / 1000),
            authority,
            platformId,
            collateralAmount,
            tokenPrice,
            collateralMint,
          );
          await this.solanaTxService.logStateTransition({
            entityType: 'campaign',
            entityId: solanaCampaignId,
            previousState: 'none',
            newState: 'draft',
            triggeredBy: input.callerRole ?? 'system',
            triggerRole: input.callerRole ?? 'system',
            metadata: {signature: campaignSig, method: 'createCampaign'},
          });
        } catch (error: unknown) {
          const msg = error instanceof Error ? error.message : String(error);
          console.error('[SolanaPublish] createCampaign failed:', msg);
        }

        if (collateralAmount > 0) {
          try {
            const depositorAta = this.anchorClient.deriveAta(authority, collateralMint);
            const collateralSig = await this.anchorClient.depositCollateral(
              solanaCampaignId,
              collateralAmount,
              depositorAta,
            );
            const depositId = this.solanaPdaService.deriveDeterministicId(
              'solana-collateral',
              [solanaCampaignId, authority],
            );
            await this.solanaCollateralRepository.create({
              depositId,
              campaignId: solanaCampaignId,
              depositor: authority,
              amount: collateralAmount,
              collateralMint,
              status: 'confirmed',
              txSignature: collateralSig,
              metadata: {},
              createdAt: new Date(),
              updatedAt: new Date(),
            }, {transaction});
            await this.solanaTxService.logStateTransition({
              entityType: 'collateral',
              entityId: solanaCampaignId,
              previousState: 'none',
              newState: 'deposited',
              triggeredBy: input.callerRole ?? 'system',
              triggerRole: input.callerRole ?? 'system',
              metadata: {signature: collateralSig, amount: collateralAmount},
            });
          } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : String(error);
            console.error('[SolanaPublish] depositCollateral failed:', msg);
          }
        }

        try {
          const activateSig = await this.anchorClient.activateCampaign(solanaCampaignId);
          await this.solanaCampaignRepository.updateById(campaign.id, {
            state: 'active',
          }, {transaction});
          await this.solanaTxService.logStateTransition({
            entityType: 'campaign',
            entityId: solanaCampaignId,
            previousState: 'draft',
            newState: 'active',
            triggeredBy: input.callerRole ?? 'system',
            triggerRole: input.callerRole ?? 'system',
            metadata: {signature: activateSig, method: 'activateCampaign'},
          });
        } catch (error: unknown) {
          const msg = error instanceof Error ? error.message : String(error);
          console.error('[SolanaPublish] activateCampaign failed:', msg);
        }
      }

      await this.projectRepository.updateById(input.legacyProjectId, {
        contractAddress: projectPda,
        state: 'active' as ProjectState,
      }, {transaction});

      await this.campaignRepository.updateById(campaign.id, {
        contractAddress: campaignPda,
      }, {transaction});

      await transaction.commit();
      return {projectPda, campaignPda};
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
}
