import {Transaction} from '../../../node_modules/loopback-datasource-juggler/types/transaction-mixin';
import auditsJson from '../../seed-data/forTest/Audits.json';
import campaignsJson from '../../seed-data/forTest/Campaigns.json';
import channelsJson from '../../seed-data/forTest/Channels.json';
import companiesJson from '../../seed-data/forTest/Companies.json';
import companyChannelJson from '../../seed-data/forTest/CompanyChannels.json';
import companyFileStorageJson from '../../seed-data/forTest/CompanyFileStorages.json';
import companyLocationJson from '../../seed-data/forTest/CompanyLocations.json';
import locationJson from '../../seed-data/forTest/Locations.json';
import milestonesJson from '../../seed-data/forTest/Milestones.json';
import paymentsJson from '../../seed-data/forTest/Payments.json';
import projectFileStorageJson from '../../seed-data/forTest/ProjectFileStorages.json';
import projectLocationJson from '../../seed-data/forTest/ProjectLocations.json';
import projectsJson from '../../seed-data/forTest/Projects.json';
import teamMembersJson from '../../seed-data/forTest/TeamMembers.json';
import tokensJson from '../../seed-data/forTest/Tokens.json';
import userChannelsJson from '../../seed-data/forTest/UserChannels.json';
import {auditRepository, campaignRepository, channelRepository, companyChannelRepository, companyFileStorageRepository, companyLocationRepository, companyRepository, locationRepository, milestoneRepository, paymentRepository, projectFileStorageRepository, projectLocationRepository, projectRepository, teamMemberRepository, tokenRepository, userChannelRepository} from './repository.helpers';
import {deleteProjectsById as deleteProjectsByIdSql} from '../../utils/project-deletion';

export const projectId = 'afb5ec4a-644d-4825-bd3a-622f4f120eed';
export const fullEmptyprojectId = 'a5b2cebf-77f0-4096-bbd1-98a4900e3024';
export const fullProjectId = '9da004b7-6131-4627-aa1a-0edef29aceda';
export const noOwnedProjectFile = 'cc927af8-6197-45a2-aabd-0a2203ee83ef';

export const fakeTokenAddress = '0x3034F9H03E4F7HWE0834G0E8G3408AGRF03A487GF4';
export const projectTokenAddress = '4FLhoe7btG9V95agSRqsMdN4Uft1RbContBKTCJA4moL';
export const campaignTokenAddress = 'CwGM8eJD39tEG2dbdTFEPrUZomVG9fmt5qfHqkPSt4ai';

export const fakeTokenData = {
  name: 'Token',
  ticker: 'THT',
  supply: '1000',
  decimals: 15,
}

export const fakeCampaignDataReturned = {
  projectAddress: '',
  minFundraisingGoal: '10000',
  fundraisingGoal: '15000',
  startDate: new Date(),
  endDate: new Date(),
  tokenPrice: 7,
  state: 'NOT_STARTED',
  totalRaised: '0',
  warranty: '1000',
  tokensSold: '0',
  incomes: '0',
  projectToken: '0x23423',
  usdtToken: '0x34534',
  isCollateralLocked: false
}

//dates from Payments.json
export const fakePaymentsData = [
  {
    paymentDate: new Date('2025-01-01T00:00:00Z'),
    ratio: 30,
    profitability: 5,
    isPaid: true
  },
  {
    paymentDate: new Date('2025-03-01T00:00:00Z'),
    ratio: 30,
    profitability: 10,
    isPaid: false
  },
  {
    paymentDate: new Date('2025-06-01T00:00:00Z'),
    ratio: 40,
    profitability: 15,
    isPaid: false
  }
]

export const fakePermanentPaymentData = {
  startPaymentDate: new Date('2025-01-01T00:00:00Z'),
  periodNum: 2
}

export const userWithProjects = {
  email: 'aiacoviellib@blogger.com',
  password: 'password',
}
export const userWithoutProjects = {
  email: 'asnalhamc@samsung.com',
  password: 'password',
}
export const userWithFullProjects = {
  email: 'nlubomirskie@gizmodo.com',
  password: 'password',
}

export const newTestAudit = {
  link: 'http://localhost:5011/sample-file.svg'
}

export async function loadEmptyProjectsFromJson() {
  await locationRepository.createAll(locationJson.map(l => ({
    id: l.id,
    lat: l.lat.toString(),
    lng: l.lng.toString(),
  })));
  await companyRepository.createAll(companiesJson);
  await projectRepository.createAll(projectsJson);
  await campaignRepository.createAll(campaignsJson);
  await tokenRepository.createAll(tokensJson);
  await auditRepository.createAll(auditsJson);
  await channelRepository.createAll(channelsJson);
  await companyFileStorageRepository.createAll(companyFileStorageJson);
  await companyChannelRepository.createAll(companyChannelJson);
  await companyLocationRepository.createAll(companyLocationJson);
  await milestoneRepository.createAll(milestonesJson);
  await paymentRepository.createAll(paymentsJson);
  await projectFileStorageRepository.createAll(projectFileStorageJson);
  await projectLocationRepository.createAll(projectLocationJson);
  await teamMemberRepository.createAll(teamMembersJson);
  await userChannelRepository.createAll(userChannelsJson);
}

export async function unloadEmptyProjectsFromJson() {
  await deleteProjectsById(projectsJson.map(p => p.id));
}

export async function deleteProjectsById(ids: string[], transaction?: Transaction) {
  await deleteProjectsByIdSql(projectRepository.dataSource, ids, transaction);
}
