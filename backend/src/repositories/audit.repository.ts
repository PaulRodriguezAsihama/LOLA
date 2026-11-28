import {Getter, inject} from '@loopback/core';
import {BelongsToAccessor, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {Audit, AuditRelations, FileStorage, Project} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {FileStorageRepository} from './file-storage.repository';
import {ProjectRepository} from './project.repository';

export class AuditRepository extends BaseRepository<
  Audit,
  typeof Audit.prototype.id,
  AuditRelations
> {

  public readonly project: BelongsToAccessor<Project, typeof Audit.prototype.id>;

  public readonly image: BelongsToAccessor<FileStorage, typeof Audit.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('ProjectRepository') protected projectRepositoryGetter: Getter<ProjectRepository>, @repository.getter('FileStorageRepository') protected fileStorageRepositoryGetter: Getter<FileStorageRepository>,
  ) {
    super(Audit, dataSource);
    this.image = this.createBelongsToAccessorFor('image', fileStorageRepositoryGetter,);
    this.registerInclusionResolver('image', this.image.inclusionResolver);
    this.project = this.createBelongsToAccessorFor('project', projectRepositoryGetter,);
    this.registerInclusionResolver('project', this.project.inclusionResolver);
  }
}
