import path from 'path';
import {DocumentType, VerificationFileType, VerificationState} from '../../enums';
import fileStoragesJson from '../../seed-data/forTest/FileStorages.json';
import identityFilesJson from '../../seed-data/forTest/IdentityFiles.json';
import identityRequestsJson from '../../seed-data/forTest/IdentityRequests.json';
import {fileStorageRepository, identityFileRepository, identityRequestRepository} from './repository.helpers';

export const countryUSAId = '2fd26807-41ec-4411-b7cd-951c96ed500a';
export const countryWithouRegions = 'f71f9d4b-b47d-468e-b5e5-70d4d59865be';
export const noExistingCountryId = '2fd24444-4144-4444-b7cd-951c96ed500a';
export const alabama = 'Alabama';

export const userToVerifyId = 'dfbd50c7-3193-40fb-a85d-9f465212c488';
export const rejectedUserId = 'ffdc9138-6f06-47c3-8838-09038ee8259f';
export const userWithoutRequestsId = 'fa03e78f-9a29-4317-bb82-ef037a0d8201';
export const noExistingUserId = '2fd26807-41ec-4411-b7cd-951c96ed500a';

export const userTochangeRole = 'a5e7f1b8-1065-4c96-8ba4-cdf65df33183';

export const testUserData = {
  name: "Jonny",
  lastName: "Doe",
  homeAddress: "92280 Schiller Hill",
  countryId: countryUSAId,
  region: alabama,
  phone: "+86 253 632 9849",
  documentType: "dni",
  documentNumber: "342532"
}

export const fakeFilePath = path.resolve('./src/__tests__/assets/delete.jpg');

export async function loadVerificationsFromJson() {
  await identityRequestRepository.createAll(
    identityRequestsJson.map(i => ({
      ...i,
      documentType: i.documentType as DocumentType,
      state: i.state as VerificationState,
      comment: i.comment ?? undefined
    }))
  );

  await identityFileRepository.createAll(
    identityFilesJson.map(f => ({
      ...f,
      tag: f.tag as VerificationFileType
    }))
  );
}

export async function unloadVerificationsFromJson() {
  await deleteIdentityRequestsById(identityRequestsJson.map(f => f.id));
}

export async function deleteIdentityRequestsById(ids: string[]) {
  if (ids.length === 0) return;

  const query = `
    WITH deleted_identity_files AS (
        DELETE FROM "identityfile"
        WHERE identityrequestid = ANY($1)
    )
    DELETE FROM "identityrequest"
    WHERE id = ANY($1);
  ;`;

  await identityRequestRepository.dataSource.execute(query, [ids]);
}

export async function loadFileStoragesFromJson() {
  await fileStorageRepository.createAll(fileStoragesJson);
}

export async function deleteFileStoragesById(ids: string[]) {
  if (ids.length === 0) return [];

  const query = `
    DELETE FROM "filestorage"
    WHERE id = ANY($1);
  ;`;

  await fileStorageRepository.dataSource.execute(query, [ids]);
}

export async function unloadFileStoragesFromJson() {
  await deleteFileStoragesById(fileStoragesJson.map(u => u.id));
}
