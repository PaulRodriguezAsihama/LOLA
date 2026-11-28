import {belongsTo, model, property} from '@loopback/repository';
import {FileStorage, FileStorageWithRelations} from './file-storage.model';
import {Project, ProjectWithRelations} from './project.model';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Audit model to save the project audit companies',
  settings: {
    forceId: false,
    foreignKeys: {
      project: {
        name: 'fk_audit_project',
        foreignKey: 'projectid',
        entityKey: 'id',
        entity: 'Project',
      },
      image: {
        name: 'fk_audit_filestorage',
        foreignKey: 'imageid',
        entityKey: 'id',
        entity: 'FileStorage',
      },
    }
  },
})
export class Audit extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'Milestone id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    description: 'Link to the audit page',
    postgresql: {
      dataType: 'varchar',
      dataLength: 255
    }
  })
  link: string;

  @belongsTo(() => Project, {}, {postgresql: {dataType: 'uuid'}})
  projectId: string;

  @belongsTo(() => FileStorage, {}, {postgresql: {dataType: 'uuid'}})
  imageId: string;

  constructor(data?: Partial<Audit>) {
    super(data);
  }
}

export interface AuditRelations {
  project: ProjectWithRelations;
  image: FileStorageWithRelations;
}

export type AuditWithRelations = Audit & AuditRelations;
