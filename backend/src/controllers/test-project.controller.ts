// Uncomment these imports to begin using these cool features!

import {authenticate} from '@loopback/authentication';
import {UserRepository} from '@loopback/authentication-jwt';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {repository} from '@loopback/repository';
import {del, HttpErrors, param, patch, post, requestBody, Response, RestBindings} from '@loopback/rest';
import moment from 'moment';
import {deleteFileStoragesById, deleteProjectsById} from '../utils/project-deletion';
import {UserRole} from '../enums';
import {NewFileStorageWithRelations, Project} from '../models';
import {AuditRepository, CampaignRepository, ChannelRepository, CompanyChannelRepository, CompanyFileStorageRepository, CompanyLocationRepository, CompanyRepository, FileStorageRepository, IdentityFileRepository, IdentityRequestRepository, LocationRepository, MilestoneRepository, NewRepository, PaymentRepository, ProjectFileStorageRepository, ProjectLocationRepository, ProjectRepository, TeamMemberRepository, TokenRepository, UserChannelRepository, UserCredentialRepository} from '../repositories';
import fullProject from '../seed-data/forCypress/fullProject.json';
import {ProjectService} from '../services';
import {LocalStorageService} from '../services/local-storage.service';
import {SolanaCampaignService} from '../services/solana-campaign.service';
import {SolanaCollateralService} from '../services/solana-collateral.service';
import {SolanaCampaignRepository} from '../repositories';
import {PublicKey} from '@solana/web3.js';
import {PROD_MODE} from '../utils/others';
import {NewTestProjectRequest} from './requests/test-project.request';
import {newTestProjectResponses} from './responses/test-project.response';
import {TestProjectModel} from './schemas/test-project.schema';

// import {inject} from '@loopback/core';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.SUPER]
})
export class TestProjectController {
  constructor(
    @repository(FileStorageRepository)
    private fileStorageRepository: FileStorageRepository,
    @repository(UserCredentialRepository)
    private userCredentialRepository: UserCredentialRepository,
    @repository(UserRepository)
    private userRepository: UserRepository,
    @repository(IdentityFileRepository)
    private identityFileRepository: IdentityFileRepository,
    @repository(IdentityRequestRepository)
    private identityRequestRepository: IdentityRequestRepository,
    @repository(ProjectRepository)
    private projectRepository: ProjectRepository,
    @repository(CampaignRepository)
    private campaignRepository: CampaignRepository,
    @repository(CompanyRepository)
    private companyRepository: CompanyRepository,
    @repository(TokenRepository)
    private tokenRepository: TokenRepository,
    @repository(LocationRepository)
    private locationRepository: LocationRepository,
    @repository(AuditRepository)
    private auditRepository: AuditRepository,
    @repository(ChannelRepository)
    private channelRepository: ChannelRepository,
    @repository(CompanyFileStorageRepository)
    private companyFileStorageRepository: CompanyFileStorageRepository,
    @repository(TeamMemberRepository)
    private teamMemberRepository: TeamMemberRepository,
    @repository(CompanyChannelRepository)
    private companyChannelRepository: CompanyChannelRepository,
    @repository(ProjectLocationRepository)
    private projectLocationRepository: ProjectLocationRepository,
    @repository(CompanyLocationRepository)
    private companyLocationRepository: CompanyLocationRepository,
    @repository(MilestoneRepository)
    private milestoneRepository: MilestoneRepository,
    @repository(PaymentRepository)
    private paymentRepository: PaymentRepository,
    @repository(ProjectFileStorageRepository)
    private projectFileStorageRepository: ProjectFileStorageRepository,
    @repository(UserChannelRepository)
    private userChannelRepository: UserChannelRepository,
    @repository(NewRepository)
    private newRepository: NewRepository,
    @inject('services.ProjectService')
    private projectService: ProjectService,
    @inject('services.SolanaCampaignService')
    private solanaCampaignService: SolanaCampaignService,
    @inject('services.SolanaCollateralService')
    private solanaCollateralService: SolanaCollateralService,
    @repository(SolanaCampaignRepository)
    private solanaCampaignRepository: SolanaCampaignRepository,
    @inject('services.LocalStorageService')
    private localStorageService: LocalStorageService,
  ) { }

  @post('/test-projects', {
    summary: 'Create a new full project with optional parameters',
    responses: newTestProjectResponses
  })
  async createTestProject(
    @requestBody(NewTestProjectRequest)
    request: TestProjectModel,
  ): Promise<Project> {
    if (!await this.userRepository.exists(request.ownerId)) {
      throw new HttpErrors.NotFound('User not found');
    }
    const transaction = await this.userRepository.dataSource.beginTransaction({
      isolationLevel: 'READ COMMITTED',
    });

    try {
      await this.fileStorageRepository.createAll(fullProject.fileStorages, {transaction});
      await this.userRepository.createAll(fullProject.users, {transaction});
      await this.locationRepository.createAll(fullProject.locations, {transaction});
      await this.companyRepository.create({
        ...fullProject.company,
        userId: request.ownerId
      }, {transaction});
      const project = await this.projectRepository.create(fullProject.project, {transaction});
      const campaign = await this.campaignRepository.create({
        ...fullProject.campaign,
        startDate: request.startDate ?? moment().add(1, 'month').toDate(),
        endDate: request.endDate ?? moment().add(3, 'months').toDate(),
      }, {transaction});
      await this.tokenRepository.create(fullProject.token, {transaction});
      await this.auditRepository.createAll(fullProject.audits, {transaction});
      await this.channelRepository.createAll(fullProject.channels, {transaction});
      await this.companyFileStorageRepository.createAll(fullProject.companyFileStorages, {transaction});
      await this.companyChannelRepository.createAll(fullProject.companyChannels, {transaction});
      await this.companyLocationRepository.createAll(fullProject.companyLocations, {transaction});
      await this.milestoneRepository.createAll(fullProject.milestones, {transaction});
      await this.paymentRepository.createAll(fullProject.payments.map(payment => ({
        ...payment,
        paymentDate: moment(campaign.endDate).add(1, 'day').toDate()
      })), {transaction});
      await this.projectLocationRepository.createAll(fullProject.projectLocations, {transaction});
      await this.projectFileStorageRepository.createAll(fullProject.projectFileStorages, {transaction});
      await this.teamMemberRepository.createAll(fullProject.teamMembers, {transaction});
      await this.userChannelRepository.createAll(fullProject.userChannels, {transaction});
      await transaction.commit();

      return await this.projectRepository.findById(project.id, {
        include: ['campaigns', 'tokens', 'company']
      });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  @del('/test-projects/{id}')
  async deleteTestProject(
    @param.path.string('id', {schema: {type: 'string', format: 'uuid'}}) id: string,
    @inject(RestBindings.Http.RESPONSE)
    resp: Response,
  ): Promise<void> {
    if (!await this.projectRepository.exists(id)) {
      throw HttpErrors.NotFound('Project not found');
    }

    await this.deleteProjectNews(id, resp);
    const transaction = await this.projectRepository.dataSource.beginTransaction({
      isolationLevel: 'READ COMMITTED'
    });
    const files = await this.projectService.findAllProjectFiles(id);
    // Both deletes inside the transaction, and commit it: before, the transaction
    // was never committed (nothing got deleted) and the file delete ran outside
    // it, waiting on rows that transaction kept locked.
    try {
      const ds = this.projectRepository.dataSource;
      await deleteProjectsById(ds, [id], transaction);
      await deleteFileStoragesById(ds, files.map(f => f.id), transaction);
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  @patch('/test-projects/{id}/activate')
  async activateProject(
    @param.path.string('id', {schema: {type: 'string', format: 'uuid'}}) id: string,
  ) {
    const project = await this.projectRepository.findById(id, {
      include: ['campaigns']
    });

    const campaignAddress = project.campaigns?.at(0)?.contractAddress;

    if (!campaignAddress) {
      return;
    }

    try {
      new PublicKey(campaignAddress);
    } catch {
      throw HttpErrors.Conflict('La campaña no es una campaña Solana válida');
    }

    const solanaCampaign = await this.solanaCampaignRepository.findOne({
      where: {campaignPda: campaignAddress},
    });

    if (!solanaCampaign) {
      return;
    }

    const campaign = project.campaigns!.at(0)!;
    const collateralMint = process.env.SOLANA_COLLATERAL_MINT_USDT ?? '';
    const collateralAmount = campaign.warranty ? Math.floor(campaign.warranty * (campaign.fundraisingGoal ?? 0) / 100) : 0;

    if (collateralAmount > 0 && collateralMint) {
      await this.solanaCollateralService.deposit({
        campaignId: solanaCampaign.campaignId,
        depositor: project.recoveryWallet!,
        amount: collateralAmount,
        collateralMint,
      });
    }

    await this.solanaCampaignService.updateState(solanaCampaign.campaignId, 'active');
    return this.solanaCampaignService.getByCampaignId(solanaCampaign.campaignId);
  }

  async deleteProjectNews(projectId: string, resp: Response) {
    const newsInDB = await this.newRepository.find({
      where: {projectId},
      include: [{
        relation: 'newFileStorages',
        scope: {
          include: [{
            relation: 'fileStorage'
          }]
        }
      }]
    });

    if (newsInDB.length === 0) {
      return;
    }

    const fileStorages = (newsInDB.flatMap(n => n.newFileStorages
      ? n.newFileStorages as NewFileStorageWithRelations[]
      : [] as NewFileStorageWithRelations[]
    )).map((nf) => nf.fileStorage!);

    const transaction = await this.newRepository.dataSource.beginTransaction({
      isolationLevel: 'READ COMMITTED'
    });

    try {
      for (const newInDb of newsInDB) {
        await this.newRepository.newFileStorages(newInDb.id).delete(undefined, {transaction});
        await this.newRepository.deleteById(newInDb.id, {transaction});
      }
      await this.localStorageService.deleteFiles(fileStorages, transaction);
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      const message = {
        message: 'No fue posible borrar las noticias',
        details: error.message ?? error
      };

      if (PROD_MODE) {
        message.details = '';
      }
      resp.status(500).send(message);
    }
  }
}
