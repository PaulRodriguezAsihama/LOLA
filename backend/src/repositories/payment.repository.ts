import {Getter, inject} from '@loopback/core';
import {BelongsToAccessor, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {Campaign, Payment, PaymentRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {CampaignRepository} from './campaign.repository';

export class PaymentRepository extends BaseRepository<
  Payment,
  typeof Payment.prototype.id,
  PaymentRelations
> {

  public readonly campaign: BelongsToAccessor<Campaign, typeof Payment.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('CampaignRepository') protected campaignRepositoryGetter: Getter<CampaignRepository>,
  ) {
    super(Payment, dataSource);
    this.campaign = this.createBelongsToAccessorFor('campaign', campaignRepositoryGetter,);
    this.registerInclusionResolver('campaign', this.campaign.inclusionResolver);
  }
}
