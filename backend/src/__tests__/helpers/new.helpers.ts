import newsJson from '../../seed-data/forTest/News.json';
import {newRepository} from './repository.helpers';


export async function loadNewsFromJson() {
  await newRepository.createAll(newsJson.map(i => ({
    ...i,
    projectId: i.projectId ?? undefined
  })));
}

export async function unloadNewsFromJson() {
  await deleteNewsByid(newsJson.map(f => f.id));
}

export async function deleteNewsByid(ids: string[]) {
  if (ids.length === 0) return;

  const query = `
    WITH deleted_new_files AS (
        DELETE FROM "newfilestorage"
        WHERE newid = ANY($1)
    )
    DELETE FROM "new"
    WHERE id = ANY($1);
  ;`;

  await newRepository.dataSource.execute(query, [ids]);
}
