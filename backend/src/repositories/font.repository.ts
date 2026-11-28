import {Getter, inject} from '@loopback/core';
import {HasManyRepositoryFactory, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {Font, FontRelations, Project} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {ProjectRepository} from './project.repository';

export class FontRepository extends BaseRepository<
  Font,
  typeof Font.prototype.id,
  FontRelations
> {

  public readonly projects: HasManyRepositoryFactory<Project, typeof Font.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('ProjectRepository') protected projectRepositoryGetter: Getter<ProjectRepository>,
  ) {
    super(Font, dataSource);
    this.projects = this.createHasManyRepositoryFactoryFor('projects', projectRepositoryGetter,);
    this.registerInclusionResolver('projects', this.projects.inclusionResolver);
  }
}
