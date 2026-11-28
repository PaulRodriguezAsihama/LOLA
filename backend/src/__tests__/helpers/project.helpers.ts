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
  if (ids.length === 0) return;

  const query = `
    with companies as (
      select c.id from company c, project p where p.companyid=c.id and p.id=any($1)
    ),
    projectlocations as (
      select l.id from projectlocation pl, location l where pl.locationid=l.id and pl.projectid=any($1)
    ),
    companylocations as (
      select l.id from companylocation cl, location l where cl.locationid=l.id and cl.companyid in (select id from companies)
    ),
    campaigns as (
      select c.id from campaign c where projectid=any($1)
    ),
    teamusers as (
      select u.id from "user" u, teammember t where t.userid=u.id and u.id not in (select userid from usercredential) and t.companyid in (select id from companies)
    ),
    allteamusers as (
      select u.id from "user" u, teammember t where t.userid=u.id and t.companyid in (select id from companies)
    ),
    companychannels as (
      select c.id from channel c, companychannel cc where cc.channelid=c.id and cc.companyid in (select id from companies)
    ),
    userchannels as (
      select c.id from channel c, userchannel u where c.id=u.channelid and u.userid in (select id from allteamusers)
    ),
    target_solana_projects as (
      select sp.id, sp.projectId from solana_project sp
      where sp.projectPda in (select contractAddress from project where id = any($1))
    ),
    target_solana_campaigns as (
      select sc.id, sc.campaignId from solana_campaign sc
      where sc.projectId in (select projectId from target_solana_projects)
         or sc.campaignPda in (select contractAddress from campaign where projectid = any($1))
    ),
    target_solana_investments as (
      select si.id, si.investmentId from solana_investment si
      where si.campaignId in (select campaignId from target_solana_campaigns)
    ),
    target_solana_collaterals as (
      select sc2.id, sc2.depositId from solana_collateral sc2
      where sc2.campaignId in (select campaignId from target_solana_campaigns)
    ),
    target_solana_txs as (
      select st.id from solana_tx st
      where (st.referenceType = 'campaignId' and st.referenceId in (select campaignId from target_solana_campaigns))
         or (st.referenceType = 'investmentId' and st.referenceId in (select investmentId from target_solana_investments))
         or (st.referenceType = 'depositId' and st.referenceId in (select depositId from target_solana_collaterals))
    ),
    deleted_st as (delete from solana_tx where id in (select id from target_solana_txs)),
    deleted_si as (delete from solana_investment where id in (select id from target_solana_investments)),
    deleted_sc as (delete from solana_collateral where id in (select id from target_solana_collaterals)),
    deleted_sy as (delete from solana_campaign where id in (select id from target_solana_campaigns)),
    deleted_sp as (delete from solana_project where id in (select id from target_solana_projects)),
    deleted_n as (delete from "new" where projectid = any($1)),
    deleted_nfs as (delete from newfilestorage where newid in (select id from deleted_n)),
    deleted_vs as (delete from visit where projectid = any($1)),
    deleted_cf as (delete from companyfilestorage where companyid in (select id from companies)),
    deleted_pf as (delete from projectfilestorage where projectid = any($1)),
    deleted_pl as (delete from projectlocation where projectid = any($1)),
    deleted_l as (delete from location where id in (select id from projectlocations)),
    deleted_cl as (delete from companylocation where companyid in (select id from companies)),
    deleted_cls as (delete from location where id in (select id from companylocations)),
    deleted_py as (delete from payment where campaignid in (select id from campaigns)),
    deleted_ppy as (delete from periodicpayment where campaignid in (select id from campaigns)),
    deleted_m as (delete from milestone where campaignid in (select id from campaigns)),
    deleted_tm as (delete from teammember where companyid in (select id from companies)),
    deleted_uc as (delete from userchannel where userid in (select id from allteamusers)),
    deleted_uch as (delete from channel where id in (select id from userchannels)),
    deleted_tu as (delete from "user" where id in (select id from teamusers)),
    deleted_cch as (delete from companychannel where companyid in (select id from companies)),
    deleted_ch as (delete from channel where id in (select id from companychannels)),
    deleted_caf as (delete from campaignfilestorage where campaignid in (select id from campaigns)),
    deleted_t as (delete from "token" where projectid = any($1)),
    deleted_ca as (delete from campaign where projectid = any($1)),
    deleted_a as (delete from audit where projectid = any($1)),
    deleted_p as (delete from project where id = any($1))
    delete from company where id in (select id from companies);
  `;

  await projectRepository.dataSource.execute(query, [ids], {transaction});
}
