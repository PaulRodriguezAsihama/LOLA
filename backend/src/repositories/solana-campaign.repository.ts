import {inject} from '@loopback/core';
import {PgDataSource} from '../datasources';
import {SolanaCampaign, SolanaCampaignRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';

export class SolanaCampaignRepository extends BaseRepository<
  SolanaCampaign,
  typeof SolanaCampaign.prototype.id,
  SolanaCampaignRelations
> {
  constructor(
    @inject('datasources.pg') dataSource: PgDataSource,
  ) {
    super(SolanaCampaign, dataSource);
  }
}
