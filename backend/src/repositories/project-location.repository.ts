import {inject} from '@loopback/core';
import {PgDataSource} from '../datasources';
import {ProjectLocation, ProjectLocationRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';

export class ProjectLocationRepository extends BaseRepository<
  ProjectLocation,
  typeof ProjectLocation.prototype.id,
  ProjectLocationRelations
> {
  constructor(
    @inject('datasources.pg') dataSource: PgDataSource,
  ) {
    super(ProjectLocation, dataSource);
  }
}
