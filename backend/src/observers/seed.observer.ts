

import {PROD_MODE} from '../utils/others';
import {
  /* inject, Application, CoreBindings, */
  lifeCycleObserver, // The decorator
  LifeCycleObserver, // The interface
} from '@loopback/core';
import {repository} from '@loopback/repository';
import {DocumentType, VerificationFileType, VerificationState} from '../enums';
import {AuditRepository, CampaignRepository, ChannelRepository, ColorPaletteRepository, CompanyChannelRepository, CompanyFileStorageRepository, CompanyLocationRepository, CompanyRepository, CountryRepository, FileStorageRepository, FontRepository, IdentityFileRepository, IdentityRequestRepository, LocationRepository, MilestoneRepository, NewFileStorageRepository, NewRepository, PaymentRepository, ProjectFileStorageRepository, ProjectLocationRepository, ProjectRepository, TeamMemberRepository, TokenRepository, UserChannelRepository, UserCredentialRepository, UserRepository} from '../repositories';
import auditsJson from '../seed-data/forDev/Audits.json';
import campaignsJson from '../seed-data/forDev/Campaigns.json';
import channelsjson from '../seed-data/forDev/Channels.json';
import companiesJson from '../seed-data/forDev/Companies.json';
import companyChannelJson from '../seed-data/forDev/CompanyChannels.json';
import companyFileStorageJson from '../seed-data/forDev/CompanyFileStorages.json';
import companyLocationJson from '../seed-data/forDev/CompanyLocations.json';
import credentialsJson from '../seed-data/forDev/Credentials.json';
import fileStoragesJson from '../seed-data/forDev/FileStorages.json';
import identityFilesJson from '../seed-data/forDev/IdentityFiles.json';
import identityRequestsJson from '../seed-data/forDev/IdentityRequests.json';
import locationJson from '../seed-data/forDev/Locations.json';
import milestonesJson from '../seed-data/forDev/Milestones.json';
import newFileStorageJson from '../seed-data/forDev/NewFileStorages.json';
import newsJson from '../seed-data/forDev/News.json';
import newFilesJson from '../seed-data/forDev/NewsFiles.json';
import paymentsJson from '../seed-data/forDev/Payments.json';
import projectFileStorageJson from '../seed-data/forDev/ProjectFileStorages.json';
import projectLocationJson from '../seed-data/forDev/ProjectLocations.json';
import projectsJson from '../seed-data/forDev/Projects.json';
import teamMembersJson from '../seed-data/forDev/TeamMembers.json';
import tokensJson from '../seed-data/forDev/Tokens.json';
import userChannelsJson from '../seed-data/forDev/UserChannels.json';
import usersJson from '../seed-data/forDev/Users.json';
import colorPalettesJson from '../seed-data/forProd/colorPalettes.json';
import countriesJson from '../seed-data/forProd/countries.json';
import fontsJson from '../seed-data/forProd/fonts.json';

/**
 * This class will be bound to the application as a `LifeCycleObserver` during
 * `boot`
 */
@lifeCycleObserver('Seed')
export class SeedObserver implements LifeCycleObserver {

  constructor(
    @repository(CountryRepository)
    private countryRepository: CountryRepository,
    @repository(ColorPaletteRepository)
    private colorPaletteRepository: ColorPaletteRepository,
    @repository(FontRepository)
    private fontRepository: FontRepository,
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
    @repository(NewFileStorageRepository)
    private newFileStorageRepository: NewFileStorageRepository,
  ) { }


  /**
   * This method will be invoked when the application initializes. It will be
   * called at most once for a given application instance.
   */
  async init(): Promise<void> {
    // Add your logic for init
  }

  /**
   * This method will be invoked when the application starts.
   */
  async start(): Promise<void> {
    let count = await this.countryRepository.count();
    if (count.count === 0) {
      const countryData = countriesJson.map(({id, name, nameISO, regions}) => ({id, name, nameISO, regions}));
      await this.countryRepository.createAll(JSON.parse(JSON.stringify(countryData)));
    }

    count = await this.fontRepository.count();
    if (count.count === 0) {
      await this.fontRepository.createAll(fontsJson);
    }

    count = await this.colorPaletteRepository.count();
    if (count.count === 0) {
      await this.colorPaletteRepository.createAll(colorPalettesJson);
    }
    if (!PROD_MODE) {
      try {
        await this.seedDevDatabase();
      } catch (err) {
        console.warn('Seed dev database failed (non-fatal):', err.message);
      }
    }
  }

  /**
   * This method will be invoked when the application stops.
   */
  async stop(): Promise<void> {
    // Add your logic for stop
  }

  private async seedDevDatabase() {
    await this.fileStorageRepository.createAllIfNotExists(fileStoragesJson, 'id');
    await this.fileStorageRepository.createAllIfNotExists(newFilesJson, 'id');

    await this.userRepository.createAllIfNotExists(
      usersJson.map(user => ({
        ...user,
        name: user.name ?? undefined,
        lastName: user.lastName ?? undefined,
        homeAddress: user.homeAddress ?? undefined,
        countryId: user.countryId ?? undefined,
        region: user.region ?? undefined,
        phone: user.phone ?? undefined,
      })),
      'id'
    );

    await this.userCredentialRepository.createAllIfNotExists(credentialsJson, 'id');

    await this.identityRequestRepository.createAllIfNotExists(
      identityRequestsJson.map(i => ({
        ...i,
        documentType: i.documentType as DocumentType,
        state: i.state as VerificationState,
        comment: i.comment ?? undefined
      })),
      'id'
    );

    await this.identityFileRepository.createAllIfNotExists(
      identityFilesJson.map(f => ({
        ...f,
        tag: f.tag as VerificationFileType
      })),
      'id'
    );


    await this.locationRepository.createAllIfNotExists(locationJson.map(l => ({
      id: l.id,
      lat: l.lat.toString(),
      lng: l.lng.toString(),
    })), 'id');
    await this.companyRepository.createAllIfNotExists(companiesJson, 'id');
    await this.projectRepository.createAllIfNotExists(projectsJson, 'id');
    await this.campaignRepository.createAllIfNotExists(campaignsJson, 'id');
    await this.tokenRepository.createAllIfNotExists(
      tokensJson.map(i => ({
        ...i,
        ticker: i.ticker ?? undefined
      })), 'id'
    );
    await this.auditRepository.createAllIfNotExists(auditsJson, 'id');
    await this.channelRepository.createAllIfNotExists(channelsjson, 'id');
    await this.companyFileStorageRepository.createAllIfNotExists(companyFileStorageJson, 'id');
    await this.companyChannelRepository.createAllIfNotExists(companyChannelJson, 'id');
    await this.companyLocationRepository.createAllIfNotExists(companyLocationJson, 'id');
    await this.milestoneRepository.createAllIfNotExists(milestonesJson, 'id');
    await this.paymentRepository.createAllIfNotExists(paymentsJson, 'id');
    await this.projectFileStorageRepository.createAllIfNotExists(projectFileStorageJson, 'id');
    await this.projectLocationRepository.createAllIfNotExists(projectLocationJson, 'id');
    await this.teamMemberRepository.createAllIfNotExists(teamMembersJson, 'id');
    await this.userChannelRepository.createAllIfNotExists(userChannelsJson, 'id');
    await this.newRepository.createAllIfNotExists(newsJson, 'id');
    await this.newFileStorageRepository.createAllIfNotExists(newFileStorageJson, 'id');
  }
}
