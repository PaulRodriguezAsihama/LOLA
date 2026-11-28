import {Getter, inject} from '@loopback/core';
import {BelongsToAccessor, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {Campaign, PeriodicPayment, PeriodicPaymentRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {CampaignRepository} from './campaign.repository';

export class PeriodicPaymentRepository extends BaseRepository<
  PeriodicPayment,
  typeof PeriodicPayment.prototype.id,
  PeriodicPaymentRelations
> {

  public readonly campaign: BelongsToAccessor<Campaign, typeof PeriodicPayment.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('CampaignRepository') protected campaignRepositoryGetter: Getter<CampaignRepository>,
  ) {
    super(PeriodicPayment, dataSource);
    this.campaign = this.createBelongsToAccessorFor('campaign', campaignRepositoryGetter,);
    this.registerInclusionResolver('campaign', this.campaign.inclusionResolver);
  }
}
