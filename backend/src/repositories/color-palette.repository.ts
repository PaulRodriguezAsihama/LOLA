import {Getter, inject} from '@loopback/core';
import {HasManyRepositoryFactory, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {ColorPalette, ColorPaletteRelations, Project} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {ProjectRepository} from './project.repository';

export class ColorPaletteRepository extends BaseRepository<
  ColorPalette,
  typeof ColorPalette.prototype.id,
  ColorPaletteRelations
> {

  public readonly projects: HasManyRepositoryFactory<Project, typeof ColorPalette.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('ProjectRepository') protected projectRepositoryGetter: Getter<ProjectRepository>,
  ) {
    super(ColorPalette, dataSource);
    this.projects = this.createHasManyRepositoryFactoryFor('projects', projectRepositoryGetter,);
    this.registerInclusionResolver('projects', this.projects.inclusionResolver);
  }
}
