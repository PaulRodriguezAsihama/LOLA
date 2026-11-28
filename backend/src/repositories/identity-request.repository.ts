import {Getter, inject} from '@loopback/core';
import {BelongsToAccessor, HasManyRepositoryFactory, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {IdentityFile, IdentityRequest, IdentityRequestRelations, User} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {FileStorageRepository} from './file-storage.repository';
import {IdentityFileRepository} from './identity-file.repository';
import {UserRepository} from './user.repository';

export class IdentityRequestRepository extends BaseRepository<
  IdentityRequest,
  typeof IdentityRequest.prototype.id,
  IdentityRequestRelations
> {

  public readonly user: BelongsToAccessor<User, typeof IdentityRequest.prototype.id>;

  public readonly identityFiles: HasManyRepositoryFactory<IdentityFile, typeof IdentityRequest.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('UserRepository') protected userRepositoryGetter: Getter<UserRepository>, @repository.getter('FileStorageRepository') protected fileStorageRepositoryGetter: Getter<FileStorageRepository>, @repository.getter('IdentityFileRepository') protected identityFileRepositoryGetter: Getter<IdentityFileRepository>,
  ) {
    super(IdentityRequest, dataSource);
    this.identityFiles = this.createHasManyRepositoryFactoryFor('identityFiles', identityFileRepositoryGetter,);
    this.registerInclusionResolver('identityFiles', this.identityFiles.inclusionResolver);
    this.user = this.createBelongsToAccessorFor('user', userRepositoryGetter,);
    this.registerInclusionResolver('user', this.user.inclusionResolver);
  }
}
