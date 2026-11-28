import {belongsTo, hasMany, model, property} from '@loopback/repository';
import {NewState} from '../enums';
import {NewFileStorage, NewFileStorageWithRelations} from './new-file-storage.model';
import {Project, ProjectWithRelations} from './project.model';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'New model to save news of a project or CattleToken',
  settings: {
    forceId: false,
    allowExtendedOperators: true,
    foreignKeys: {
      project: {
        name: 'fk_new_project',
        foreignKey: 'projectid',
        entityKey: 'id',
        entity: 'Project',
      },
    },
  },
})
export class New extends TimeStamp {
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
    type: 'array',
    itemType: 'string',
    required: false,
    default: [],
    description: 'The tags for the new',
    postgresql: {
      dataType: 'varchar[]',
    }
  })
  tags: string[];

  @property({
    type: 'date',
    description: 'The date when the new will be posted',
  })
  postDate?: Date;

  @property({
    type: 'string',
    description: 'The new title',
    postgresql: {
      dataType: 'varchar',
      dataLength: 64
    }
  })
  title?: string;

  @property({
    type: 'string',
    description: 'The new content in HTML'
  })
  content?: string;

  @property({
    type: 'string',
    description: 'The new optional video link',
    postgresql: {
      dataType: 'varchar',
      dataLength: 255
    }
  })
  videoLink?: string;

  @property({
    type: 'string',
    default: NewState.DRAFT,
    description: 'The state of the new that can be one of:' + Object.values(NewState),
    postgresql: {
      dataType: 'varchar',
      dataLength: 16
    },
    jsonSchema: {
      enum: Object.values(NewState)
    }
  })
  state: NewState;

  @belongsTo(() => Project, {}, {postgresql: {dataType: 'uuid'}})
  projectId?: string;

  @hasMany(() => NewFileStorage)
  newFileStorages: NewFileStorage[];

  constructor(data?: Partial<New>) {
    super(data);
  }
}

export interface NewRelations {
  project?: ProjectWithRelations;
  newFileStorages?: NewFileStorageWithRelations[];
}

export type NewWithRelations = New & NewRelations;
