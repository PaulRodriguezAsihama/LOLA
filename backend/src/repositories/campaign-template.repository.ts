import {inject} from '@loopback/core';
import {PgDataSource} from '../datasources';
import {CampaignTemplate, CampaignTemplateRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';

export class CampaignTemplateRepository extends BaseRepository<
  CampaignTemplate,
  typeof CampaignTemplate.prototype.id,
  CampaignTemplateRelations
> {
  constructor(
    @inject('datasources.pg') dataSource: PgDataSource,
  ) {
    super(CampaignTemplate, dataSource);
  }
}
