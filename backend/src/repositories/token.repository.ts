import {Getter, inject} from '@loopback/core';
import {BelongsToAccessor, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {Project, Token, TokenRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {ProjectRepository} from './project.repository';

export class TokenRepository extends BaseRepository<
  Token,
  typeof Token.prototype.id,
  TokenRelations
> {

  public readonly project: BelongsToAccessor<Project, typeof Token.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('ProjectRepository') protected projectRepositoryGetter: Getter<ProjectRepository>,
  ) {
    super(Token, dataSource);
    this.project = this.createBelongsToAccessorFor('project', projectRepositoryGetter,);
    this.registerInclusionResolver('project', this.project.inclusionResolver);
  }
}
