import {Getter, inject} from '@loopback/core';
import {BelongsToAccessor, HasManyRepositoryFactory, HasManyThroughRepositoryFactory, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {Audit, Campaign, ColorPalette, Company, Font, Location, Project, ProjectLocation, ProjectRelations, Token, ProjectFileStorage, New, Visit} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {AuditRepository} from './audit.repository';
import {CampaignRepository} from './campaign.repository';
import {ColorPaletteRepository} from './color-palette.repository';
import {CompanyRepository} from './company.repository';
import {FontRepository} from './font.repository';
import {LocationRepository} from './location.repository';
import {ProjectLocationRepository} from './project-location.repository';
import {TokenRepository} from './token.repository';
import {ProjectFileStorageRepository} from './project-file-storage.repository';
import {NewRepository} from './new.repository';
import {VisitRepository} from './visit.repository';

export class ProjectRepository extends BaseRepository<
  Project,
  typeof Project.prototype.id,
  ProjectRelations
> {

  public readonly colorPalette: BelongsToAccessor<ColorPalette, typeof Project.prototype.id>;

  public readonly font: BelongsToAccessor<Font, typeof Project.prototype.id>;

  public readonly company: BelongsToAccessor<Company, typeof Project.prototype.id>;

  public readonly campaigns: HasManyRepositoryFactory<Campaign, typeof Project.prototype.id>;

  public readonly audits: HasManyRepositoryFactory<Audit, typeof Project.prototype.id>;

  public readonly tokens: HasManyRepositoryFactory<Token, typeof Project.prototype.id>;

  public readonly locations: HasManyThroughRepositoryFactory<Location, typeof Location.prototype.id,
    ProjectLocation,
    typeof Project.prototype.id
  >;

  public readonly projectFileStorages: HasManyRepositoryFactory<ProjectFileStorage, typeof Project.prototype.id>;

  public readonly news: HasManyRepositoryFactory<New, typeof Project.prototype.id>;

  public readonly visits: HasManyRepositoryFactory<Visit, typeof Project.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('ColorPaletteRepository') protected colorPaletteRepositoryGetter: Getter<ColorPaletteRepository>, @repository.getter('FontRepository') protected fontRepositoryGetter: Getter<FontRepository>, @repository.getter('CompanyRepository') protected companyRepositoryGetter: Getter<CompanyRepository>, @repository.getter('CampaignRepository') protected campaignRepositoryGetter: Getter<CampaignRepository>, @repository.getter('AuditRepository') protected auditRepositoryGetter: Getter<AuditRepository>, @repository.getter('TokenRepository') protected tokenRepositoryGetter: Getter<TokenRepository>, @repository.getter('ProjectLocationRepository') protected projectLocationRepositoryGetter: Getter<ProjectLocationRepository>, @repository.getter('LocationRepository') protected locationRepositoryGetter: Getter<LocationRepository>, @repository.getter('ProjectFileStorageRepository') protected projectFileStorageRepositoryGetter: Getter<ProjectFileStorageRepository>, @repository.getter('NewRepository') protected newRepositoryGetter: Getter<NewRepository>, @repository.getter('VisitRepository') protected visitRepositoryGetter: Getter<VisitRepository>,
  ) {
    super(Project, dataSource);
    this.visits = this.createHasManyRepositoryFactoryFor('visits', visitRepositoryGetter,);
    this.registerInclusionResolver('visits', this.visits.inclusionResolver);
    this.news = this.createHasManyRepositoryFactoryFor('news', newRepositoryGetter,);
    this.registerInclusionResolver('news', this.news.inclusionResolver);
    this.projectFileStorages = this.createHasManyRepositoryFactoryFor('projectFileStorages', projectFileStorageRepositoryGetter,);
    this.registerInclusionResolver('projectFileStorages', this.projectFileStorages.inclusionResolver);
    this.locations = this.createHasManyThroughRepositoryFactoryFor('locations', locationRepositoryGetter, projectLocationRepositoryGetter,);
    this.registerInclusionResolver('locations', this.locations.inclusionResolver);
    this.tokens = this.createHasManyRepositoryFactoryFor('tokens', tokenRepositoryGetter,);
    this.registerInclusionResolver('tokens', this.tokens.inclusionResolver);
    this.audits = this.createHasManyRepositoryFactoryFor('audits', auditRepositoryGetter,);
    this.registerInclusionResolver('audits', this.audits.inclusionResolver);
    this.campaigns = this.createHasManyRepositoryFactoryFor('campaigns', campaignRepositoryGetter,);
    this.registerInclusionResolver('campaigns', this.campaigns.inclusionResolver);
    this.company = this.createBelongsToAccessorFor('company', companyRepositoryGetter,);
    this.registerInclusionResolver('company', this.company.inclusionResolver);
    this.font = this.createBelongsToAccessorFor('font', fontRepositoryGetter,);
    this.registerInclusionResolver('font', this.font.inclusionResolver);
    this.colorPalette = this.createBelongsToAccessorFor('colorPalette', colorPaletteRepositoryGetter,);
    this.registerInclusionResolver('colorPalette', this.colorPalette.inclusionResolver);
  }
}
