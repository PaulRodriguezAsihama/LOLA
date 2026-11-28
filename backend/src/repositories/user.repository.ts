import {Getter, inject} from '@loopback/core';
import {HasManyRepositoryFactory, repository, BelongsToAccessor, HasManyThroughRepositoryFactory} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {User, UserCredential, UserRelations, FileStorage, Country, IdentityRequest, Company, TeamMember, Channel, UserChannel, Wallet} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {UserCredentialRepository} from './user-credential.repository';
import {FileStorageRepository} from './file-storage.repository';
import {CountryRepository} from './country.repository';
import {IdentityRequestRepository} from './identity-request.repository';
import {CompanyRepository} from './company.repository';
import {TeamMemberRepository} from './team-member.repository';
import {UserChannelRepository} from './user-channel.repository';
import {ChannelRepository} from './channel.repository';
import {WalletRepository} from './wallet.repository';

export class UserRepository extends BaseRepository<
  User,
  typeof User.prototype.id,
  UserRelations
> {

  public readonly userCredentials: HasManyRepositoryFactory<UserCredential, typeof User.prototype.id>;

  public readonly profile: BelongsToAccessor<FileStorage, typeof User.prototype.id>;

  public readonly country: BelongsToAccessor<Country, typeof User.prototype.id>;

  public readonly identityRequests: HasManyRepositoryFactory<IdentityRequest, typeof User.prototype.id>;

  public readonly companies: HasManyRepositoryFactory<Company, typeof User.prototype.id>;

  public readonly teamMembers: HasManyRepositoryFactory<TeamMember, typeof User.prototype.id>;

  public readonly channels: HasManyThroughRepositoryFactory<Channel, typeof Channel.prototype.id,
          UserChannel,
          typeof User.prototype.id
        >;

  public readonly wallets: HasManyRepositoryFactory<Wallet, typeof User.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('UserCredentialRepository') protected userCredentialRepositoryGetter: Getter<UserCredentialRepository>, @repository.getter('FileStorageRepository') protected fileStorageRepositoryGetter: Getter<FileStorageRepository>, @repository.getter('CountryRepository') protected countryRepositoryGetter: Getter<CountryRepository>, @repository.getter('IdentityRequestRepository') protected identityRequestRepositoryGetter: Getter<IdentityRequestRepository>, @repository.getter('CompanyRepository') protected companyRepositoryGetter: Getter<CompanyRepository>, @repository.getter('TeamMemberRepository') protected teamMemberRepositoryGetter: Getter<TeamMemberRepository>, @repository.getter('UserChannelRepository') protected userChannelRepositoryGetter: Getter<UserChannelRepository>, @repository.getter('ChannelRepository') protected channelRepositoryGetter: Getter<ChannelRepository>, @repository.getter('WalletRepository') protected walletRepositoryGetter: Getter<WalletRepository>,
  ) {
    super(User, dataSource);
    this.wallets = this.createHasManyRepositoryFactoryFor('wallets', walletRepositoryGetter,);
    this.registerInclusionResolver('wallets', this.wallets.inclusionResolver);
    this.channels = this.createHasManyThroughRepositoryFactoryFor('channels', channelRepositoryGetter, userChannelRepositoryGetter,);
    this.registerInclusionResolver('channels', this.channels.inclusionResolver);
    this.teamMembers = this.createHasManyRepositoryFactoryFor('teamMembers', teamMemberRepositoryGetter,);
    this.registerInclusionResolver('teamMembers', this.teamMembers.inclusionResolver);
    this.companies = this.createHasManyRepositoryFactoryFor('companies', companyRepositoryGetter,);
    this.registerInclusionResolver('companies', this.companies.inclusionResolver);
    this.identityRequests = this.createHasManyRepositoryFactoryFor('identityRequests', identityRequestRepositoryGetter,);
    this.registerInclusionResolver('identityRequests', this.identityRequests.inclusionResolver);
    this.country = this.createBelongsToAccessorFor('country', countryRepositoryGetter,);
    this.registerInclusionResolver('country', this.country.inclusionResolver);
    this.profile = this.createBelongsToAccessorFor('profile', fileStorageRepositoryGetter,);
    this.registerInclusionResolver('profile', this.profile.inclusionResolver);
    this.userCredentials = this.createHasManyRepositoryFactoryFor('userCredentials', userCredentialRepositoryGetter,);
    this.registerInclusionResolver('userCredentials', this.userCredentials.inclusionResolver);
  }

  async findCredentials(userId: typeof User.prototype.id): Promise<UserCredential[] | undefined> {
    try {
      return await this.userCredentials(userId).find();
    } catch (err) {
      if (err.code === 'ENTITY_NOT_FOUND') {
        return undefined;
      }
      throw err;
    }
  }
}
