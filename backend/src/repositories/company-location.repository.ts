import {inject} from '@loopback/core';
import {PgDataSource} from '../datasources';
import {CompanyLocation, CompanyLocationRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';

export class CompanyLocationRepository extends BaseRepository<
  CompanyLocation,
  typeof CompanyLocation.prototype.id,
  CompanyLocationRelations
> {
  constructor(
    @inject('datasources.pg') dataSource: PgDataSource,
  ) {
    super(CompanyLocation, dataSource);
  }
}
