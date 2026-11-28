import {UserWithRelations} from '@loopback/authentication-jwt';
import {hasMany, hasOne, model, property} from '@loopback/repository';
import {FileType} from '../enums';
import {Audit, AuditWithRelations} from './audit.model';
import {CampaignFileStorage, CampaignFileStorageWithRelations} from './campaign-file-storage.model';
import {CompanyFileStorage, CompanyFileStorageWithRelations} from './company-file-storage.model';
import {IdentityFile, IdentityFileWithRelations} from './identity-file.model';
import {NewFileStorage, NewFileStorageWithRelations} from './new-file-storage.model';
import {ProjectFileStorage} from './project-file-storage.model';
import {TimeStamp} from './time-stamp.model';
import {User} from './user.model';

@model({
  description: 'File storage model when the information of the files is stored',
  settings: {
    forceId: false,
  }
})
export class FileStorage extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    postgresql: {
      dataType: 'uuid',
    },
    description: 'File id',
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {
      dataType: 'varchar',
      length: 64,
    },
    description: 'name of the file',
  })
  originalName: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {
      dataType: 'varchar',
      length: 32,
    },
    index: {
      unique: true,
    },
    description: 'key of the file',
  })
  key: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {
      dataType: 'varchar',
      length: 512,
    },
    description: 'link of the file in the bucket',
  })
  linkFile: string;

  @property({
    type: 'number',
    required: true,
    postgresql: {
      dataType: 'BIGINT',
    },
    description: 'Size file in bytes',
    jsonSchema: {
      minimum: 0,
      errorMessage: {
        minimum: 'Negative values are not allowed',
      },
    },
  })
  size: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {
      dataType: 'varchar',
      length: 16,
    },
  })
  bucket: string;

  @property({
    type: 'string',
    required: true,
    description: 'mime type of the file',
    postgresql: {
      dataType: 'varchar',
      length: 127,
    },
  })
  mimeType: string;

  @property({
    type: 'string',
    required: true,
    description: 'type of the file, can be one of:' + Object.values(FileType),
    postgresql: {
      dataType: 'varchar',
      length: 20,
    },
    enum: Object.values(FileType),
  })
  fileType: string;

  @hasOne(() => User, {keyTo: 'profileId'})
  user?: User;

  @hasMany(() => IdentityFile)
  identityFiles?: IdentityFile[];

  @hasMany(() => CompanyFileStorage)
  companyFileStorages?: CompanyFileStorage[];

  @hasMany(() => Audit, {keyTo: 'imageId'})
  audits?: Audit[];

  @hasMany(() => CampaignFileStorage)
  campaignFileStorages?: CampaignFileStorage[];

  @hasMany(() => ProjectFileStorage)
  projectFileStorages: ProjectFileStorage[];

  @hasMany(() => NewFileStorage)
  newFileStorages: NewFileStorage[];

  constructor(data?: Partial<FileStorage>) {
    super(data);
  }
}

export interface FileStorageRelations {
  user?: UserWithRelations;
  identityFiles?: IdentityFileWithRelations[];
  companyFileStorages?: CompanyFileStorageWithRelations[];
  audits?: AuditWithRelations[];
  campaignFileStorages?: CampaignFileStorageWithRelations[];
  newFileStorages?: NewFileStorageWithRelations[];
}

export type FileStorageWithRelations = FileStorage & FileStorageRelations;
