import {Getter, inject} from '@loopback/core';
import {HasManyThroughRepositoryFactory, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {Channel, ChannelRelations, Company, CompanyChannel, User, UserChannel} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {CompanyChannelRepository} from './company-channel.repository';
import {CompanyRepository} from './company.repository';
import {UserChannelRepository} from './user-channel.repository';
import {UserRepository} from './user.repository';

export class ChannelRepository extends BaseRepository<
  Channel,
  typeof Channel.prototype.id,
  ChannelRelations
> {

  public readonly users: HasManyThroughRepositoryFactory<User, typeof User.prototype.id,
    UserChannel,
    typeof Channel.prototype.id
  >;

  public readonly companies: HasManyThroughRepositoryFactory<Company, typeof Company.prototype.id,
    CompanyChannel,
    typeof Channel.prototype.id
  >;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('UserChannelRepository') protected userChannelRepositoryGetter: Getter<UserChannelRepository>, @repository.getter('UserRepository') protected userRepositoryGetter: Getter<UserRepository>, @repository.getter('CompanyChannelRepository') protected companyChannelRepositoryGetter: Getter<CompanyChannelRepository>, @repository.getter('CompanyRepository') protected companyRepositoryGetter: Getter<CompanyRepository>,
  ) {
    super(Channel, dataSource);
    this.companies = this.createHasManyThroughRepositoryFactoryFor('companies', companyRepositoryGetter, companyChannelRepositoryGetter,);
    this.registerInclusionResolver('companies', this.companies.inclusionResolver);
    this.users = this.createHasManyThroughRepositoryFactoryFor('users', userRepositoryGetter, userChannelRepositoryGetter,);
    this.registerInclusionResolver('users', this.users.inclusionResolver);
  }
}
