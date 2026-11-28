import {Getter, inject} from '@loopback/core';
import {BelongsToAccessor, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {Company, TeamMember, TeamMemberRelations, User} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {CompanyRepository} from './company.repository';
import {UserRepository} from './user.repository';

export class TeamMemberRepository extends BaseRepository<
  TeamMember,
  typeof TeamMember.prototype.id,
  TeamMemberRelations
> {

  public readonly company: BelongsToAccessor<Company, typeof TeamMember.prototype.id>;

  public readonly user: BelongsToAccessor<User, typeof TeamMember.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('CompanyRepository') protected companyRepositoryGetter: Getter<CompanyRepository>, @repository.getter('UserRepository') protected userRepositoryGetter: Getter<UserRepository>,
  ) {
    super(TeamMember, dataSource);
    this.user = this.createBelongsToAccessorFor('user', userRepositoryGetter,);
    this.registerInclusionResolver('user', this.user.inclusionResolver);
    this.company = this.createBelongsToAccessorFor('company', companyRepositoryGetter,);
    this.registerInclusionResolver('company', this.company.inclusionResolver);
  }
}
