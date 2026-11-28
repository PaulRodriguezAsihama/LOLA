import {Getter, inject} from '@loopback/core';
import {BelongsToAccessor, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {FileStorage, IdentityFile, IdentityFileRelations, IdentityRequest} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {FileStorageRepository} from './file-storage.repository';
import {IdentityRequestRepository} from './identity-request.repository';

export class IdentityFileRepository extends BaseRepository<
  IdentityFile,
  typeof IdentityFile.prototype.id,
  IdentityFileRelations
> {

  public readonly identityRequest: BelongsToAccessor<IdentityRequest, typeof IdentityFile.prototype.id>;

  public readonly fileStorage: BelongsToAccessor<FileStorage, typeof IdentityFile.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('IdentityRequestRepository') protected identityRequestRepositoryGetter: Getter<IdentityRequestRepository>, @repository.getter('FileStorageRepository') protected fileStorageRepositoryGetter: Getter<FileStorageRepository>,
  ) {
    super(IdentityFile, dataSource);
    this.fileStorage = this.createBelongsToAccessorFor('fileStorage', fileStorageRepositoryGetter,);
    this.registerInclusionResolver('fileStorage', this.fileStorage.inclusionResolver);
    this.identityRequest = this.createBelongsToAccessorFor('identityRequest', identityRequestRepositoryGetter,);
    this.registerInclusionResolver('identityRequest', this.identityRequest.inclusionResolver);
  }
}
