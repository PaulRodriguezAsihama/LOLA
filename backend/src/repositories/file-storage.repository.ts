import {Getter, inject} from '@loopback/core';
import {HasManyRepositoryFactory, HasOneRepositoryFactory, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {FileStorage, FileStorageRelations, IdentityFile, User, CompanyFileStorage, Audit, CampaignFileStorage, ProjectFileStorage, NewFileStorage} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {IdentityFileRepository} from './identity-file.repository';
import {UserRepository} from './user.repository';
import {CompanyFileStorageRepository} from './company-file-storage.repository';
import {AuditRepository} from './audit.repository';
import {CampaignFileStorageRepository} from './campaign-file-storage.repository';
import {ProjectFileStorageRepository} from './project-file-storage.repository';
import {NewFileStorageRepository} from './new-file-storage.repository';

export class FileStorageRepository extends BaseRepository<
  FileStorage,
  typeof FileStorage.prototype.id,
  FileStorageRelations
> {

  public readonly user: HasOneRepositoryFactory<User, typeof FileStorage.prototype.id>;

  public readonly identityFiles: HasManyRepositoryFactory<IdentityFile, typeof FileStorage.prototype.id>;

  public readonly companyFileStorages: HasManyRepositoryFactory<CompanyFileStorage, typeof FileStorage.prototype.id>;

  public readonly audits: HasManyRepositoryFactory<Audit, typeof FileStorage.prototype.id>;

  public readonly campaignFileStorages: HasManyRepositoryFactory<CampaignFileStorage, typeof FileStorage.prototype.id>;

  public readonly projectFileStorages: HasManyRepositoryFactory<ProjectFileStorage, typeof FileStorage.prototype.id>;

  public readonly newFileStorages: HasManyRepositoryFactory<NewFileStorage, typeof FileStorage.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('UserRepository') protected userRepositoryGetter: Getter<UserRepository>, @repository.getter('IdentityFileRepository') protected identityFileRepositoryGetter: Getter<IdentityFileRepository>, @repository.getter('CompanyFileStorageRepository') protected companyFileStorageRepositoryGetter: Getter<CompanyFileStorageRepository>, @repository.getter('AuditRepository') protected auditRepositoryGetter: Getter<AuditRepository>, @repository.getter('CampaignFileStorageRepository') protected campaignFileStorageRepositoryGetter: Getter<CampaignFileStorageRepository>, @repository.getter('ProjectFileStorageRepository') protected projectFileStorageRepositoryGetter: Getter<ProjectFileStorageRepository>, @repository.getter('NewFileStorageRepository') protected newFileStorageRepositoryGetter: Getter<NewFileStorageRepository>,
  ) {
    super(FileStorage, dataSource);
    this.newFileStorages = this.createHasManyRepositoryFactoryFor('newFileStorages', newFileStorageRepositoryGetter,);
    this.registerInclusionResolver('newFileStorages', this.newFileStorages.inclusionResolver);
    this.projectFileStorages = this.createHasManyRepositoryFactoryFor('projectFileStorages', projectFileStorageRepositoryGetter,);
    this.registerInclusionResolver('projectFileStorages', this.projectFileStorages.inclusionResolver);
    this.campaignFileStorages = this.createHasManyRepositoryFactoryFor('campaignFileStorages', campaignFileStorageRepositoryGetter,);
    this.registerInclusionResolver('campaignFileStorages', this.campaignFileStorages.inclusionResolver);
    this.audits = this.createHasManyRepositoryFactoryFor('audits', auditRepositoryGetter,);
    this.registerInclusionResolver('audits', this.audits.inclusionResolver);
    this.companyFileStorages = this.createHasManyRepositoryFactoryFor('companyFileStorages', companyFileStorageRepositoryGetter,);
    this.registerInclusionResolver('companyFileStorages', this.companyFileStorages.inclusionResolver);
    this.identityFiles = this.createHasManyRepositoryFactoryFor('identityFiles', identityFileRepositoryGetter,);
    this.registerInclusionResolver('identityFiles', this.identityFiles.inclusionResolver);
    this.user = this.createHasOneRepositoryFactoryFor('user', userRepositoryGetter);
    this.registerInclusionResolver('user', this.user.inclusionResolver);
  }
}
