import {Getter, inject} from '@loopback/core';
import {HasManyThroughRepositoryFactory, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {Company, CompanyLocation, Location, LocationRelations, Project, ProjectLocation} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {CompanyLocationRepository} from './company-location.repository';
import {CompanyRepository} from './company.repository';
import {ProjectLocationRepository} from './project-location.repository';
import {ProjectRepository} from './project.repository';

export class LocationRepository extends BaseRepository<
  Location,
  typeof Location.prototype.id,
  LocationRelations
> {

  public readonly companies: HasManyThroughRepositoryFactory<Company, typeof Company.prototype.id,
    CompanyLocation,
    typeof Location.prototype.id
  >;

  public readonly projects: HasManyThroughRepositoryFactory<Project, typeof Project.prototype.id,
    ProjectLocation,
    typeof Location.prototype.id
  >;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('CompanyLocationRepository') protected companyLocationRepositoryGetter: Getter<CompanyLocationRepository>, @repository.getter('CompanyRepository') protected companyRepositoryGetter: Getter<CompanyRepository>, @repository.getter('ProjectLocationRepository') protected projectLocationRepositoryGetter: Getter<ProjectLocationRepository>, @repository.getter('ProjectRepository') protected projectRepositoryGetter: Getter<ProjectRepository>,
  ) {
    super(Location, dataSource);
    this.projects = this.createHasManyThroughRepositoryFactoryFor('projects', projectRepositoryGetter, projectLocationRepositoryGetter,);
    this.registerInclusionResolver('projects', this.projects.inclusionResolver);
    this.companies = this.createHasManyThroughRepositoryFactoryFor('companies', companyRepositoryGetter, companyLocationRepositoryGetter,);
    this.registerInclusionResolver('companies', this.companies.inclusionResolver);
  }
}
