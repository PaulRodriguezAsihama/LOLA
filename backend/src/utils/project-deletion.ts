import {juggler} from '@loopback/repository';
import type {Transaction} from 'loopback-datasource-juggler';

/**
 * Hard-delete projects and everything that hangs from them (company, campaigns,
 * locations, team, files metadata, news, visits and their Solana mirror rows)
 * in a single statement.
 *
 * Lives in production code: it used to be in __tests__/helpers, which made the
 * API import test helpers (and open a second Postgres pool at load time).
 * Two bugs made the old query fail on every call: it used `solana_project`,
 * `solana_campaign`, ... (the tables are `solanaproject`, ... with LoopBack's
 * default naming), and `deleted_nfs` read from `deleted_n`, which had no
 * `RETURNING id`.
 */
export async function deleteProjectsById(
  dataSource: juggler.DataSource,
  ids: string[],
  transaction?: Transaction,
): Promise<void> {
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
      select sp.id, sp.projectid from solanaproject sp
      where sp.projectpda in (select contractaddress from project where id = any($1))
    ),
    target_solana_campaigns as (
      select sc.id, sc.campaignid from solanacampaign sc
      where sc.projectid in (select projectid from target_solana_projects)
         or sc.campaignpda in (select contractaddress from campaign where projectid = any($1))
    ),
    target_solana_investments as (
      select si.id, si.investmentid from solanainvestment si
      where si.campaignid in (select campaignid from target_solana_campaigns)
    ),
    target_solana_collaterals as (
      select sc2.id, sc2.depositid from solanacollateral sc2
      where sc2.campaignid in (select campaignid from target_solana_campaigns)
    ),
    target_solana_txs as (
      select st.id from solanatx st
      where (st.referencetype = 'campaignId' and st.referenceid in (select campaignid from target_solana_campaigns))
         or (st.referencetype = 'investmentId' and st.referenceid in (select investmentid from target_solana_investments))
         or (st.referencetype = 'depositId' and st.referenceid in (select depositid from target_solana_collaterals))
    ),
    deleted_st as (delete from solanatx where id in (select id from target_solana_txs)),
    deleted_si as (delete from solanainvestment where id in (select id from target_solana_investments)),
    deleted_sc as (delete from solanacollateral where id in (select id from target_solana_collaterals)),
    deleted_sy as (delete from solanacampaign where id in (select id from target_solana_campaigns)),
    deleted_sp as (delete from solanaproject where id in (select id from target_solana_projects)),
    deleted_n as (delete from "new" where projectid = any($1) returning id),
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

  await dataSource.execute(query, [ids], {transaction});
}

/** Delete file-storage metadata rows (the files on disk are handled by LocalStorageService). */
export async function deleteFileStoragesById(
  dataSource: juggler.DataSource,
  ids: string[],
  transaction?: Transaction,
): Promise<void> {
  if (ids.length === 0) return;
  await dataSource.execute('DELETE FROM "filestorage" WHERE id = ANY($1)', [ids], {transaction});
}
