import {Getter, inject} from '@loopback/core';
import {BelongsToAccessor, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {FileStorage, Project, ProjectFileStorage, ProjectFileStorageRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {FileStorageRepository} from './file-storage.repository';
import {ProjectRepository} from './project.repository';

export class ProjectFileStorageRepository extends BaseRepository<
  ProjectFileStorage,
  typeof ProjectFileStorage.prototype.id,
  ProjectFileStorageRelations
> {

  public readonly project: BelongsToAccessor<Project, typeof ProjectFileStorage.prototype.id>;

  public readonly fileStorage: BelongsToAccessor<FileStorage, typeof ProjectFileStorage.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('ProjectRepository') protected projectRepositoryGetter: Getter<ProjectRepository>, @repository.getter('FileStorageRepository') protected fileStorageRepositoryGetter: Getter<FileStorageRepository>,
  ) {
    super(ProjectFileStorage, dataSource);
    this.fileStorage = this.createBelongsToAccessorFor('fileStorage', fileStorageRepositoryGetter,);
    this.registerInclusionResolver('fileStorage', this.fileStorage.inclusionResolver);
    this.project = this.createBelongsToAccessorFor('project', projectRepositoryGetter,);
    this.registerInclusionResolver('project', this.project.inclusionResolver);
  }
}
