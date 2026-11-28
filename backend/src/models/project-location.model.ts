import {model, property} from '@loopback/repository';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Project and Location through model',
  settings: {
    forceId: false,
    foreignKeys: {
      project: {
        name: 'fk_projectlocation_project',
        foreignKey: 'projectid',
        entityKey: 'id',
        entity: 'Project',
      },
      location: {
        name: 'fk_projectlocation_location',
        foreignKey: 'locationid',
        entityKey: 'id',
        entity: 'Location',
      },
    },
  },
})
export class ProjectLocation extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'ProjectLocation id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {
      dataType: 'uuid',
    },
  })
  projectId: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {
      dataType: 'uuid',
    },
  })
  locationId: string;

  constructor(data?: Partial<ProjectLocation>) {
    super(data);
  }
}

export interface ProjectLocationRelations {
  // describe navigational properties here
}

export type ProjectLocationWithRelations = ProjectLocation & ProjectLocationRelations;
