import {Getter, inject} from '@loopback/core';
import {BelongsToAccessor, HasManyRepositoryFactory, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {New, NewFileStorage, NewRelations, Project} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {NewFileStorageRepository} from './new-file-storage.repository';
import {ProjectRepository} from './project.repository';

export class NewRepository extends BaseRepository<
  New,
  typeof New.prototype.id,
  NewRelations
> {

  public readonly project: BelongsToAccessor<Project, typeof New.prototype.id>;

  public readonly newFileStorages: HasManyRepositoryFactory<NewFileStorage, typeof New.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('ProjectRepository') protected projectRepositoryGetter: Getter<ProjectRepository>, @repository.getter('NewFileStorageRepository') protected newFileStorageRepositoryGetter: Getter<NewFileStorageRepository>,
  ) {
    super(New, dataSource);
    this.newFileStorages = this.createHasManyRepositoryFactoryFor('newFileStorages', newFileStorageRepositoryGetter,);
    this.registerInclusionResolver('newFileStorages', this.newFileStorages.inclusionResolver);
    this.project = this.createBelongsToAccessorFor('project', projectRepositoryGetter,);
    this.registerInclusionResolver('project', this.project.inclusionResolver);
  }
}
