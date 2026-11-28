import {belongsTo, hasMany, model, property} from '@loopback/repository';
import {ProjectState, ProjectType} from '../enums';
import {Audit, AuditWithRelations} from './audit.model';
import {Campaign, CampaignWithRelations} from './campaign.model';
import {ColorPalette, ColorPaletteWithRelations} from './color-palette.model';
import {Company, CompanyWithRelations} from './company.model';
import {Font, FontWithRelations} from './font.model';
import {Location, LocationWithRelations} from './location.model';
import {New, NewWithRelations} from './new.model';
import {ProjectFileStorage, ProjectFileStorageWithRelations} from './project-file-storage.model';
import {ProjectLocation} from './project-location.model';
import {TimeStamp} from './time-stamp.model';
import {Token, TokenWithRelations} from './token.model';
import {Visit, VisitWithRelations} from './visit.model';

@model({
  description: 'Project model to save the main data',
  settings: {
    forceId: false,
    allowExtendedOperators: true,
    foreignKeys: {
      colorPalette: {
        name: 'fk_project_color_palette',
        foreignKey: 'colorpaletteid',
        entityKey: 'id',
        entity: 'ColorPalette',
      },
      font: {
        name: 'fk_project_font',
        foreignKey: 'fontid',
        entityKey: 'id',
        entity: 'Font',
      },
      company: {
        name: 'fk_project_company',
        foreignKey: 'companyid',
        entityKey: 'id',
        entity: 'Company',
      },
    },
  },
})
export class Project extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'Project id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    description: 'Header title for sublanding page',
    postgresql: {
      dataType: 'varchar',
      dataLength: 64
    }
  })
  headerTitle?: string;

  @property({
    type: 'string',
    description: 'Header subtitle for sublanding page',
    postgresql: {
      dataType: 'varchar',
      dataLength: 255
    }
  })
  headerSubtitle?: string;

  @property({
    type: 'string',
    description: 'Description title for sublanding page',
    postgresql: {
      dataType: 'varchar',
      dataLength: 64
    }
  })
  descrTitle?: string;

  @property({
    type: 'string',
    description: 'Description subtitle for sublanding page',
    postgresql: {
      dataType: 'varchar',
      dataLength: 600
    }
  })
  descrSubtitle?: string;

  @property({
    type: 'string',
    description: 'Description video link for sublanding page',
    postgresql: {
      dataType: 'varchar',
      dataLength: 255
    }
  })
  descrVideoLink?: string;

  @property({
    type: 'string',
    description: 'Description of sudits section for sublanding page',
    postgresql: {
      dataType: 'varchar',
      dataLength: 255
    }
  })
  auditsDescription?: string;

  @property({
    type: 'string',
    description: 'Subtitle of news section for sublanding page',
    postgresql: {
      dataType: 'varchar',
      dataLength: 255
    }
  })
  newsSubtitle?: string;

  @property({
    type: 'array',
    itemType: 'string',
    required: false,
    default: [],
    description: 'The tags for the project',
    postgresql: {
      dataType: 'varchar[]',
    }
  })
  tags: string[];

  @property({
    type: 'string',
    description: 'Project wallet address for ico collection',
    postgresql: {
      dataType: 'varchar',
    }
  })
  recoveryWallet?: string;

  @property({
    type: 'boolean',
    default: false,
    description: 'True if the project is permanent, False if it is temporal',
  })
  isPermanent?: boolean;

  @property({
    type: 'string',
    default: ProjectState.DRAFT,
    description: 'The state of the project that can be one of:' + Object.values(ProjectState),
    postgresql: {
      dataType: 'varchar',
      dataLength: 16
    },
    jsonSchema: {
      enum: Object.values(ProjectState)
    }
  })
  state: ProjectState;

  @property({
    type: 'boolean',
    default: true,
    description: 'True if the project does not have problems, otherwise False',
  })
  isCorrect?: boolean;

  @property({
    type: 'string',
    description: 'Solana project account address (PDA)',
    postgresql: {
      dataType: 'varchar',
    }
  })
  contractAddress?: string;

  @property({
    type: 'string',
    description: 'The type of the project',
    postgresql: {
      dataType: 'varchar',
      dataLength: 32
    },
    jsonSchema: {
      enum: Object.values(ProjectType)
    }
  })
  projectType?: ProjectType;

  @property({
    type: 'date',
    description: 'The date when the project was soft-deleted',
    postgresql: {
      dataType: 'timestamp'
    }
  })
  deletedAt?: Date;

  @property({
    type: 'string',
    description: 'User ID who performed the soft-delete',
    postgresql: {
      dataType: 'uuid'
    }
  })
  deletedBy?: string;

  @belongsTo(() => ColorPalette, {}, {postgresql: {dataType: 'uuid'}})
  colorPaletteId?: string;

  @belongsTo(() => Font, {}, {postgresql: {dataType: 'uuid'}})
  fontId?: string;

  @belongsTo(() => Company, {}, {postgresql: {dataType: 'uuid'}})
  companyId: string;

  @hasMany(() => Campaign)
  campaigns?: Campaign[];

  @hasMany(() => Audit)
  audits?: Audit[];

  @hasMany(() => Token)
  tokens?: Token[];

  @hasMany(() => Location, {through: {model: () => ProjectLocation}})
  locations?: Location[];

  @hasMany(() => ProjectFileStorage)
  projectFileStorages: ProjectFileStorage[];

  @hasMany(() => New)
  news: New[];

  @hasMany(() => Visit)
  visits: Visit[];

  constructor(data?: Partial<Project>) {
    super(data);
  }
}

export interface ProjectRelations {
  colorPalette?: ColorPaletteWithRelations;
  font?: FontWithRelations;
  company: CompanyWithRelations;
  campaigns?: CampaignWithRelations[];
  audits?: AuditWithRelations[];
  tokens?: TokenWithRelations[];
  locations?: LocationWithRelations[];
  projectFileStorages?: ProjectFileStorageWithRelations[];
  news?: NewWithRelations[];
  visits?: VisitWithRelations[];
}

export type ProjectWithRelations = Project & ProjectRelations;
