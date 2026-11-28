import {inject, Getter} from '@loopback/core';
import {DefaultCrudRepository, repository, BelongsToAccessor} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {Visit, VisitRelations, Project} from '../models';
import {ProjectRepository} from './project.repository';

export class VisitRepository extends DefaultCrudRepository<
  Visit,
  typeof Visit.prototype.id,
  VisitRelations
> {

  public readonly project: BelongsToAccessor<Project, typeof Visit.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('ProjectRepository') protected projectRepositoryGetter: Getter<ProjectRepository>,
  ) {
    super(Visit, dataSource);
    this.project = this.createBelongsToAccessorFor('project', projectRepositoryGetter,);
    this.registerInclusionResolver('project', this.project.inclusionResolver);
  }
}
