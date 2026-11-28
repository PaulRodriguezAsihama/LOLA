import {Getter, inject} from '@loopback/core';
import {BelongsToAccessor, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {FileStorage, New, NewFileStorage, NewFileStorageRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {FileStorageRepository} from './file-storage.repository';
import {NewRepository} from './new.repository';

export class NewFileStorageRepository extends BaseRepository<
  NewFileStorage,
  typeof NewFileStorage.prototype.id,
  NewFileStorageRelations
> {

  public readonly new: BelongsToAccessor<New, typeof NewFileStorage.prototype.id>;

  public readonly fileStorage: BelongsToAccessor<FileStorage, typeof NewFileStorage.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('NewRepository') protected newRepositoryGetter: Getter<NewRepository>, @repository.getter('FileStorageRepository') protected fileStorageRepositoryGetter: Getter<FileStorageRepository>,
  ) {
    super(NewFileStorage, dataSource);
    this.fileStorage = this.createBelongsToAccessorFor('fileStorage', fileStorageRepositoryGetter,);
    this.registerInclusionResolver('fileStorage', this.fileStorage.inclusionResolver);
    this.new = this.createBelongsToAccessorFor('new', newRepositoryGetter,);
    this.registerInclusionResolver('new', this.new.inclusionResolver);
  }
}
