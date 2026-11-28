import visitsJson from '../../seed-data/forTest/Visits.json';
import walletsJson from '../../seed-data/forTest/Wallets.json';
import {visitRepository, walletRepository} from './repository.helpers';


export const fullCampaignId = 'cf0a3b35-ecbe-43ba-9095-925313c20260';
export const relatedProjectId = '9da004b7-6131-4627-aa1a-0edef29aceda';

export function getInvestors() {
  return walletsJson.map(wallet => ({
    timestamp: new Date(),
    address: wallet.address,
    amount: '2000'
  }));
}

export async function loadVisitsFromJson() {
  await visitRepository.createAll(visitsJson);
}

export async function loadWalletsFromJson() {
  await walletRepository.createAll(walletsJson);
}

export async function deleteVisitsById(ids: string[]) {
  if (ids.length === 0) return;

  const query = `
    DELETE FROM "visit"
    WHERE id = ANY($1);
  ;`;

  await visitRepository.dataSource.execute(query, [ids]);
}

export async function deleteWalletsById(ids: string[]) {
  if (ids.length === 0) return;

  const query = `
    DELETE FROM "wallet"
    WHERE id = ANY($1);
  ;`;

  await walletRepository.dataSource.execute(query, [ids]);
}

export async function unloadVisitFromJson() {
  await deleteVisitsById(visitsJson.map(d => d.id));
}

export async function unloadWalletsFromJson() {
  await deleteWalletsById(walletsJson.map(d => d.id));
}
