import {Getter, inject} from '@loopback/core';
import {BelongsToAccessor, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {Campaign, CampaignFileStorage, CampaignFileStorageRelations, FileStorage} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {CampaignRepository} from './campaign.repository';
import {FileStorageRepository} from './file-storage.repository';

export class CampaignFileStorageRepository extends BaseRepository<
  CampaignFileStorage,
  typeof CampaignFileStorage.prototype.id,
  CampaignFileStorageRelations
> {

  public readonly campaign: BelongsToAccessor<Campaign, typeof CampaignFileStorage.prototype.id>;

  public readonly fileStorage: BelongsToAccessor<FileStorage, typeof CampaignFileStorage.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('CampaignRepository') protected campaignRepositoryGetter: Getter<CampaignRepository>, @repository.getter('FileStorageRepository') protected fileStorageRepositoryGetter: Getter<FileStorageRepository>,
  ) {
    super(CampaignFileStorage, dataSource);
    this.fileStorage = this.createBelongsToAccessorFor('fileStorage', fileStorageRepositoryGetter,);
    this.registerInclusionResolver('fileStorage', this.fileStorage.inclusionResolver);
    this.campaign = this.createBelongsToAccessorFor('campaign', campaignRepositoryGetter,);
    this.registerInclusionResolver('campaign', this.campaign.inclusionResolver);
  }
}
