import {belongsTo, model, property} from '@loopback/repository';
import {FileStorage, FileStorageWithRelations} from './file-storage.model';
import {Project, ProjectWithRelations} from './project.model';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Project and FileStorage through model',
  settings: {
    forceId: false,
    foreignKeys: {
      project: {
        name: 'fk_projectfilestorage_project',
        foreignKey: 'projectid',
        entityKey: 'id',
        entity: 'Project',
      },
      fileStorage: {
        name: 'fk_projectfilestorage_filestorage',
        foreignKey: 'filestorageid',
        entityKey: 'id',
        entity: 'FileStorage',
      },
    },
  },
})
export class ProjectFileStorage extends TimeStamp {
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

  @property({
    type: 'string',
    description: 'An description of the project file',
    postgresql: {
      dataType: 'varchar',
      dataLength: 64
    },
  })
  description: string;

  @belongsTo(() => Project, {}, {postgresql: {dataType: 'uuid'}})
  projectId: string;

  @belongsTo(() => FileStorage, {}, {postgresql: {dataType: 'uuid'}})
  fileStorageId: string;

  constructor(data?: Partial<ProjectFileStorage>) {
    super(data);
  }
}

export interface ProjectFileStorageRelations {
  project: ProjectWithRelations;
  fileStorage: FileStorageWithRelations;
}

export type ProjectFileStorageWithRelations = ProjectFileStorage & ProjectFileStorageRelations;
