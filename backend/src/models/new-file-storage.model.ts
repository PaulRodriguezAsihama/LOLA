import {belongsTo, Entity, model, property} from '@loopback/repository';
import {FileStorage, FileStorageWithRelations} from './file-storage.model';
import {New, NewWithRelations} from './new.model';

@model({
  description: 'New and FileStorage through model',
  settings: {
    forceId: false,
    foreignKeys: {
      new: {
        name: 'fk_newfilestorage_project',
        foreignKey: 'newid',
        entityKey: 'id',
        entity: 'New',
      },
      fileStorage: {
        name: 'fk_newfilestorage_filestorage',
        foreignKey: 'filestorageid',
        entityKey: 'id',
        entity: 'FileStorage',
      },
    },
  },
})
export class NewFileStorage extends Entity {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'ProjectFileStorage id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    description: 'An tag to identify the project file',
    postgresql: {
      dataType: 'varchar',
      dataLength: 16
    },
  })
  tag: string;

  @belongsTo(() => New, {}, {postgresql: {dataType: 'uuid'}})
  newId: string;

  @belongsTo(() => FileStorage, {}, {postgresql: {dataType: 'uuid'}})
  fileStorageId: string;

  constructor(data?: Partial<NewFileStorage>) {
    super(data);
  }
}

export interface NewFileStorageRelations {
  new?: NewWithRelations;
  fileStorage?: FileStorageWithRelations;
}

export type NewFileStorageWithRelations = NewFileStorage & NewFileStorageRelations;
