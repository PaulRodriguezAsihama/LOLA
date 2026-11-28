import {Getter, inject} from '@loopback/core';
import {BelongsToAccessor, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {Campaign, Milestone, MilestoneRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {CampaignRepository} from './campaign.repository';

export class MilestoneRepository extends BaseRepository<
  Milestone,
  typeof Milestone.prototype.id,
  MilestoneRelations
> {

  public readonly campaign: BelongsToAccessor<Campaign, typeof Milestone.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('CampaignRepository') protected campaignRepositoryGetter: Getter<CampaignRepository>,
  ) {
    super(Milestone, dataSource);
    this.campaign = this.createBelongsToAccessorFor('campaign', campaignRepositoryGetter,);
    this.registerInclusionResolver('campaign', this.campaign.inclusionResolver);
  }
}
