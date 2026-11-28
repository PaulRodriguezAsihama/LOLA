import {inject} from '@loopback/core';
import {PgDataSource} from '../datasources';
import {CompanyChannel, CompanyChannelRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';

export class CompanyChannelRepository extends BaseRepository<
  CompanyChannel,
  typeof CompanyChannel.prototype.id,
  CompanyChannelRelations
> {
  constructor(
    @inject('datasources.pg') dataSource: PgDataSource,
  ) {
    super(CompanyChannel, dataSource);
  }
}
