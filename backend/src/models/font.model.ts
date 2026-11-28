import {hasMany, model, property} from '@loopback/repository';
import {Project, ProjectWithRelations} from './project.model';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Font model to save font data for projects',
  settings: {
    forceId: false,
  },
})
export class Font extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'Font id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    description: 'Font name',
    postgresql: {
      dataType: 'varchar',
      dataLength: 128
    }
  })
  name: string;

  @property({
    type: 'string',
    description: 'Font optional link',
    postgresql: {
      dataType: 'varchar',
      dataLength: 255
    }
  })
  link?: string;

  @hasMany(() => Project)
  projects?: Project[];

  constructor(data?: Partial<Font>) {
    super(data);
  }
}

export interface FontRelations {
  projects?: ProjectWithRelations[];
}

export type FontWithRelations = Font & FontRelations;
