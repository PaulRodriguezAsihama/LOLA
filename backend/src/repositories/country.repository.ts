import {Getter, inject} from '@loopback/core';
import {HasManyRepositoryFactory, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {Country, CountryRelations, User} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {UserRepository} from './user.repository';

export class CountryRepository extends BaseRepository<
  Country,
  typeof Country.prototype.id,
  CountryRelations
> {

  public readonly users: HasManyRepositoryFactory<User, typeof Country.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('UserRepository') protected userRepositoryGetter: Getter<UserRepository>,
  ) {
    super(Country, dataSource);
    this.users = this.createHasManyRepositoryFactoryFor('users', userRepositoryGetter,);
    this.registerInclusionResolver('users', this.users.inclusionResolver);
  }
}
