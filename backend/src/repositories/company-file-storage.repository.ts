import {Getter, inject} from '@loopback/core';
import {BelongsToAccessor, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {Company, CompanyFileStorage, CompanyFileStorageRelations, FileStorage} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {CompanyRepository} from './company.repository';
import {FileStorageRepository} from './file-storage.repository';

export class CompanyFileStorageRepository extends BaseRepository<
  CompanyFileStorage,
  typeof CompanyFileStorage.prototype.id,
  CompanyFileStorageRelations
> {

  public readonly company: BelongsToAccessor<Company, typeof CompanyFileStorage.prototype.id>;

  public readonly fileStorage: BelongsToAccessor<FileStorage, typeof CompanyFileStorage.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('CompanyRepository') protected companyRepositoryGetter: Getter<CompanyRepository>, @repository.getter('FileStorageRepository') protected fileStorageRepositoryGetter: Getter<FileStorageRepository>,
  ) {
    super(CompanyFileStorage, dataSource);
    this.fileStorage = this.createBelongsToAccessorFor('fileStorage', fileStorageRepositoryGetter,);
    this.registerInclusionResolver('fileStorage', this.fileStorage.inclusionResolver);
    this.company = this.createBelongsToAccessorFor('company', companyRepositoryGetter,);
    this.registerInclusionResolver('company', this.company.inclusionResolver);
  }
}
