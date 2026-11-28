import {Getter, inject} from '@loopback/core';
import {BelongsToAccessor, HasManyRepositoryFactory, HasManyThroughRepositoryFactory, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {Channel, Company, CompanyChannel, CompanyFileStorage, CompanyLocation, CompanyRelations, Location, Project, TeamMember, User} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {ChannelRepository} from './channel.repository';
import {CompanyChannelRepository} from './company-channel.repository';
import {CompanyFileStorageRepository} from './company-file-storage.repository';
import {CompanyLocationRepository} from './company-location.repository';
import {LocationRepository} from './location.repository';
import {ProjectRepository} from './project.repository';
import {TeamMemberRepository} from './team-member.repository';
import {UserRepository} from './user.repository';

export class CompanyRepository extends BaseRepository<
  Company,
  typeof Company.prototype.id,
  CompanyRelations
> {

  public readonly projects: HasManyRepositoryFactory<Project, typeof Company.prototype.id>;

  public readonly locations: HasManyThroughRepositoryFactory<Location, typeof Location.prototype.id,
    CompanyLocation,
    typeof Company.prototype.id
  >;

  public readonly user: BelongsToAccessor<User, typeof Company.prototype.id>;

  public readonly teamMembers: HasManyRepositoryFactory<TeamMember, typeof Company.prototype.id>;

  public readonly channels: HasManyThroughRepositoryFactory<Channel, typeof Channel.prototype.id,
    CompanyChannel,
    typeof Company.prototype.id
  >;

  public readonly companyFileStorages: HasManyRepositoryFactory<CompanyFileStorage, typeof Company.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('ProjectRepository') protected projectRepositoryGetter: Getter<ProjectRepository>, @repository.getter('CompanyLocationRepository') protected companyLocationRepositoryGetter: Getter<CompanyLocationRepository>, @repository.getter('LocationRepository') protected locationRepositoryGetter: Getter<LocationRepository>, @repository.getter('UserRepository') protected userRepositoryGetter: Getter<UserRepository>, @repository.getter('TeamMemberRepository') protected teamMemberRepositoryGetter: Getter<TeamMemberRepository>, @repository.getter('CompanyChannelRepository') protected companyChannelRepositoryGetter: Getter<CompanyChannelRepository>, @repository.getter('ChannelRepository') protected channelRepositoryGetter: Getter<ChannelRepository>, @repository.getter('CompanyFileStorageRepository') protected companyFileStorageRepositoryGetter: Getter<CompanyFileStorageRepository>,
  ) {
    super(Company, dataSource);
    this.companyFileStorages = this.createHasManyRepositoryFactoryFor('companyFileStorages', companyFileStorageRepositoryGetter,);
    this.registerInclusionResolver('companyFileStorages', this.companyFileStorages.inclusionResolver);
    this.channels = this.createHasManyThroughRepositoryFactoryFor('channels', channelRepositoryGetter, companyChannelRepositoryGetter,);
    this.registerInclusionResolver('channels', this.channels.inclusionResolver);
    this.teamMembers = this.createHasManyRepositoryFactoryFor('teamMembers', teamMemberRepositoryGetter,);
    this.registerInclusionResolver('teamMembers', this.teamMembers.inclusionResolver);
    this.user = this.createBelongsToAccessorFor('user', userRepositoryGetter,);
    this.registerInclusionResolver('user', this.user.inclusionResolver);
    this.locations = this.createHasManyThroughRepositoryFactoryFor('locations', locationRepositoryGetter, companyLocationRepositoryGetter,);
    this.registerInclusionResolver('locations', this.locations.inclusionResolver);
    this.projects = this.createHasManyRepositoryFactoryFor('projects', projectRepositoryGetter,);
    this.registerInclusionResolver('projects', this.projects.inclusionResolver);
  }
}
