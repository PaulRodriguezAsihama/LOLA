import {Getter} from '@loopback/core';

import {PgDataSource} from '../../datasources';
import {
  AuditRepository,
  CampaignFileStorageRepository,
  CampaignRepository,
  ChannelRepository,
  ColorPaletteRepository,
  CompanyChannelRepository,
  CompanyFileStorageRepository,
  CompanyLocationRepository,
  CompanyRepository,
  CountryRepository,
  FileStorageRepository,
  FontRepository,
  IdentityFileRepository,
  IdentityRequestRepository,
  LocationRepository,
  MilestoneRepository,
  NewFileStorageRepository,
  NewRepository,
  PaymentRepository,
  PeriodicPaymentRepository,
  ProjectFileStorageRepository,
  ProjectLocationRepository,
  ProjectRepository,
  TeamMemberRepository,
  TokenRepository,
  UserChannelRepository,
  UserCredentialRepository,
  UserRepository,
  VisitRepository,
  WalletRepository,
} from '../../repositories';

function getRepositoriesInstance(): {
  userRepository: UserRepository;
  userCredentialRepository: UserCredentialRepository;
  fileStorageRepository: FileStorageRepository;
  countryRepository: CountryRepository;
  identityRequestRepository: IdentityRequestRepository;
  identityFileRepository: IdentityFileRepository;
  companyRepository: CompanyRepository;
  tokenRepository: TokenRepository;
  projectRepository: ProjectRepository;
  campaignRepository: CampaignRepository;
  milestoneRepository: MilestoneRepository;
  paymentRepository: PaymentRepository;
  auditRepository: AuditRepository;
  channelRepository: ChannelRepository;
  companyFileStorageRepository: CompanyFileStorageRepository;
  companyChannelRepository: CompanyChannelRepository;
  companyLocationRepository: CompanyLocationRepository;
  locationRepository: LocationRepository;
  projectLocationRepository: ProjectLocationRepository;
  teamMemberRepository: TeamMemberRepository;
  userChannelRepository: UserChannelRepository;
  projectFileStorageRepository: ProjectFileStorageRepository;
  newFileStorageRepository: NewFileStorageRepository;
  newRepository: NewRepository;
  walletRepository: WalletRepository;
  visitRepository: VisitRepository;
} {
  const db = new PgDataSource();

  const fileStorageRepositoryGetter: Getter<FileStorageRepository> = async () => {
    return new FileStorageRepository(db, userRepositoryGetter, identityFileRepositoryGetter, CompanyFileStorageRepositoryGetter, auditRepositoryGetter, campaignFileStorageRepositoryGetter, projectFileStorageRepositoryGetter, newFileStorageRepositoryGetter);
  };

  const projectFileStorageRepositoryGetter: Getter<ProjectFileStorageRepository> = async () => {
    return new ProjectFileStorageRepository(db, projectRepositoryGetter, fileStorageRepositoryGetter);
  }

  const countryRepositoryGetter: Getter<CountryRepository> = async () => {
    return new CountryRepository(db, userRepositoryGetter);
  }

  const userCredentialRepositoryGetter: Getter<UserCredentialRepository> = async () => {
    return new UserCredentialRepository(db, userRepositoryGetter);
  };

  const colorPaletteRepositoryGetter: Getter<ColorPaletteRepository> = async () => {
    return new ColorPaletteRepository(db, projectRepositoryGetter)
  }

  const fontRepositoryGetter: Getter<FontRepository> = async () => {
    return new FontRepository(db, projectRepositoryGetter)
  }

  const milesotneRepositoryGetter: Getter<MilestoneRepository> = async () => {
    return new MilestoneRepository(db, campaignRepositoryGetter);
  }

  const paymentRepositoryGetter: Getter<PaymentRepository> = async () => {
    return new PaymentRepository(db, campaignRepositoryGetter);
  }

  const periodicPaymentRepositoryGetter: Getter<PeriodicPaymentRepository> = async () => {
    return new PeriodicPaymentRepository(db, campaignRepositoryGetter);
  }

  const campaignFileStorageRepositoryGetter: Getter<CampaignFileStorageRepository> = async () => {
    return new CampaignFileStorageRepository(db, campaignRepositoryGetter, fileStorageRepositoryGetter);
  }

  const campaignRepositoryGetter: Getter<CampaignRepository> = async () => {
    return new CampaignRepository(db, projectRepositoryGetter, milesotneRepositoryGetter, paymentRepositoryGetter, periodicPaymentRepositoryGetter, campaignFileStorageRepositoryGetter);
  }

  const auditRepositoryGetter: Getter<AuditRepository> = async () => {
    return new AuditRepository(db, projectRepositoryGetter, fileStorageRepositoryGetter);
  }

  const tokenRepositoryGetter: Getter<TokenRepository> = async () => {
    return new TokenRepository(db, projectRepositoryGetter);
  }

  const companyLocationRepositoryGetter: Getter<CompanyLocationRepository> = async () => {
    return new CompanyLocationRepository(db);
  }

  const locationRepositoryGetter: Getter<LocationRepository> = async () => {
    return new LocationRepository(db, companyLocationRepositoryGetter, companyRepositoryGetter, projectLocationRepositoryGetter, projectRepositoryGetter);
  }

  const projectLocationRepositoryGetter: Getter<ProjectLocationRepository> = async () => {
    return new ProjectLocationRepository(db);
  }

  const projectRepositoryGetter: Getter<ProjectRepository> = async () => {
    return new ProjectRepository(db, colorPaletteRepositoryGetter, fontRepositoryGetter, companyRepositoryGetter, campaignRepositoryGetter, auditRepositoryGetter, tokenRepositoryGetter, projectLocationRepositoryGetter, locationRepositoryGetter, projectFileStorageRepositoryGetter, newRepositoryGetter, visitRepositoryGetter);
  };

  const teamMemberRepositoryGetter: Getter<TeamMemberRepository> = async () => {
    return new TeamMemberRepository(db, companyRepositoryGetter, userRepositoryGetter);
  }

  const userChannelRepositoryGetter: Getter<UserChannelRepository> = async () => {
    return new UserChannelRepository(db);
  }

  const companyChannelRepositoryGetter: Getter<CompanyChannelRepository> = async () => {
    return new CompanyChannelRepository(db);
  }

  const channelRepositoryGetter: Getter<ChannelRepository> = async () => {
    return new ChannelRepository(db, userChannelRepositoryGetter, userRepositoryGetter, companyChannelRepositoryGetter, companyRepositoryGetter);
  }

  const CompanyFileStorageRepositoryGetter: Getter<CompanyFileStorageRepository> = async () => {
    return new CompanyFileStorageRepository(db, companyRepositoryGetter, fileStorageRepositoryGetter);
  }

  const companyRepositoryGetter: Getter<CompanyRepository> = async () => {
    return new CompanyRepository(db, projectRepositoryGetter, companyLocationRepositoryGetter, locationRepositoryGetter, userRepositoryGetter, teamMemberRepositoryGetter, companyChannelRepositoryGetter, channelRepositoryGetter, CompanyFileStorageRepositoryGetter);
  };

  const userRepositoryGetter: Getter<UserRepository> = async () => {
    return new UserRepository(db, userCredentialRepositoryGetter, fileStorageRepositoryGetter, countryRepositoryGetter, identityRequestRepositoryGetter, companyRepositoryGetter, teamMemberRepositoryGetter, userChannelRepositoryGetter, channelRepositoryGetter, walletRepositoryGetter);
  };

  const identityFileRepositoryGetter: Getter<IdentityFileRepository> = async () => {
    return new IdentityFileRepository(db, identityRequestRepositoryGetter, fileStorageRepositoryGetter);
  }

  const identityRequestRepositoryGetter: Getter<IdentityRequestRepository> = async () => {
    return new IdentityRequestRepository(db, userRepositoryGetter, fileStorageRepositoryGetter, identityFileRepositoryGetter);
  }

  const newFileStorageRepositoryGetter: Getter<NewFileStorageRepository> = async () => {
    return new NewFileStorageRepository(db, newRepositoryGetter, fileStorageRepositoryGetter);
  }

  const newRepositoryGetter: Getter<NewRepository> = async () => {
    return new NewRepository(db, projectRepositoryGetter, newFileStorageRepositoryGetter);
  }

  const walletRepositoryGetter: Getter<WalletRepository> = async () => {
    return new WalletRepository(db, userRepositoryGetter);
  }

  const visitRepositoryGetter: Getter<VisitRepository> = async () => {
    return new VisitRepository(db, projectRepositoryGetter);
  }

  return {
    userRepository: new UserRepository(db, userCredentialRepositoryGetter, fileStorageRepositoryGetter, countryRepositoryGetter, identityRequestRepositoryGetter, companyRepositoryGetter, teamMemberRepositoryGetter, userChannelRepositoryGetter, channelRepositoryGetter, walletRepositoryGetter),
    userCredentialRepository: new UserCredentialRepository(db, userRepositoryGetter),
    fileStorageRepository: new FileStorageRepository(db, userRepositoryGetter, identityFileRepositoryGetter, CompanyFileStorageRepositoryGetter, auditRepositoryGetter, campaignFileStorageRepositoryGetter, projectFileStorageRepositoryGetter, newFileStorageRepositoryGetter),
    countryRepository: new CountryRepository(db, userRepositoryGetter),
    identityRequestRepository: new IdentityRequestRepository(db, userRepositoryGetter, fileStorageRepositoryGetter, identityFileRepositoryGetter),
    identityFileRepository: new IdentityFileRepository(db, identityRequestRepositoryGetter, fileStorageRepositoryGetter),
    companyRepository: new CompanyRepository(db, projectRepositoryGetter, companyLocationRepositoryGetter, locationRepositoryGetter, userRepositoryGetter, teamMemberRepositoryGetter, companyChannelRepositoryGetter, channelRepositoryGetter, CompanyFileStorageRepositoryGetter),
    tokenRepository: new TokenRepository(db, projectRepositoryGetter),
    projectRepository: new ProjectRepository(db, colorPaletteRepositoryGetter, fontRepositoryGetter, companyRepositoryGetter, campaignRepositoryGetter, auditRepositoryGetter, tokenRepositoryGetter, projectLocationRepositoryGetter, locationRepositoryGetter, projectFileStorageRepositoryGetter, newRepositoryGetter, visitRepositoryGetter),
    campaignRepository: new CampaignRepository(db, projectRepositoryGetter, milesotneRepositoryGetter, paymentRepositoryGetter, periodicPaymentRepositoryGetter, campaignFileStorageRepositoryGetter),
    milestoneRepository: new MilestoneRepository(db, campaignRepositoryGetter),
    paymentRepository: new PaymentRepository(db, campaignRepositoryGetter),
    auditRepository: new AuditRepository(db, projectRepositoryGetter, fileStorageRepositoryGetter),
    channelRepository: new ChannelRepository(db, userChannelRepositoryGetter, userRepositoryGetter, companyChannelRepositoryGetter, companyRepositoryGetter),
    companyFileStorageRepository: new CompanyFileStorageRepository(db, companyRepositoryGetter, fileStorageRepositoryGetter),
    companyChannelRepository: new CompanyChannelRepository(db),
    companyLocationRepository: new CompanyLocationRepository(db),
    locationRepository: new LocationRepository(db, companyLocationRepositoryGetter, companyRepositoryGetter, projectLocationRepositoryGetter, projectRepositoryGetter),
    projectLocationRepository: new ProjectLocationRepository(db),
    teamMemberRepository: new TeamMemberRepository(db, companyRepositoryGetter, userRepositoryGetter),
    userChannelRepository: new UserChannelRepository(db),
    projectFileStorageRepository: new ProjectFileStorageRepository(db, projectRepositoryGetter, fileStorageRepositoryGetter),
    newRepository: new NewRepository(db, projectRepositoryGetter, newFileStorageRepositoryGetter),
    newFileStorageRepository: new NewFileStorageRepository(db, newRepositoryGetter, fileStorageRepositoryGetter),
    walletRepository: new WalletRepository(db, userRepositoryGetter),
    visitRepository: new VisitRepository(db, projectRepositoryGetter),
  };
}

export const {
  userRepository,
  userCredentialRepository,
  fileStorageRepository,
  countryRepository,
  identityRequestRepository,
  identityFileRepository,
  companyRepository,
  tokenRepository,
  projectRepository,
  campaignRepository,
  milestoneRepository,
  paymentRepository,
  auditRepository,
  channelRepository,
  companyFileStorageRepository,
  companyChannelRepository,
  companyLocationRepository,
  locationRepository,
  projectLocationRepository,
  teamMemberRepository,
  userChannelRepository,
  projectFileStorageRepository,
  newRepository,
  newFileStorageRepository,
  walletRepository,
  visitRepository,
} = getRepositoriesInstance();
