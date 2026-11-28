import {belongsTo, Entity, model, property} from '@loopback/repository';
import {Project, ProjectWithRelations} from './project.model';

@model({
  description: 'Visit model to save a project visit with timestamp',
  settings: {
    forceId: false,
    foreignKeys: {
      project: {
        name: 'fk_visit_project',
        foreignKey: 'projectid',
        entityKey: 'id',
        entity: 'Project',
      },
    }
  },
})
export class Visit extends Entity {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'Visit id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'date',
    default: () => new Date(),
    description: 'The date when the visit was recorded',
  })
  visitedAt: Date;

  @belongsTo(() => Project, {}, {postgresql: {dataType: 'uuid'}})
  projectId: string;

  constructor(data?: Partial<Visit>) {
    super(data);
  }
}

export interface VisitRelations {
  project?: ProjectWithRelations;
}

export type VisitWithRelations = Visit & VisitRelations;
