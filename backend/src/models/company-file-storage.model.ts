import {belongsTo, Entity, model, property} from '@loopback/repository';
import {Company, CompanyWithRelations} from './company.model';
import {FileStorage, FileStorageWithRelations} from './file-storage.model';

@model({
  description: 'Company and FileStorage through model',
  settings: {
    forceId: false,
    foreignKeys: {
      company: {
        name: 'fk_companyfilestorage_company',
        foreignKey: 'companyid',
        entityKey: 'id',
        entity: 'Company',
      },
      fileStorage: {
        name: 'fk_companyfilestorage_filestorage',
        foreignKey: 'filestorageid',
        entityKey: 'id',
        entity: 'FileStorage',
      },
    },
  },
})
export class CompanyFileStorage extends Entity {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'CompanyFileStorage id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    description: 'An tag to identify the company file',
    postgresql: {
      dataType: 'varchar',
      dataLength: 16
    },
  })
  tag: string;

  @belongsTo(() => Company, {}, {postgresql: {dataType: 'uuid'}})
  companyId: string;

  @belongsTo(() => FileStorage, {}, {postgresql: {dataType: 'uuid'}})
  fileStorageId: string;

  constructor(data?: Partial<CompanyFileStorage>) {
    super(data);
  }
}

export interface CompanyFileStorageRelations {
  company: CompanyWithRelations;
  fileStorage: FileStorageWithRelations;
}

export type CompanyFileStorageWithRelations = CompanyFileStorage & CompanyFileStorageRelations;
