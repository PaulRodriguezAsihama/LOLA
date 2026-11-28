import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    indexes: {
      myIndex: {
        createdAt: {
          keys: {
            createdAt: -1,
          },
        },
        updatedAt: {
          keys: {
            updatedAt: -1,
          },
        },
      },
    },
  },
})
export class TimeStamp extends Entity {
  @property({
    type: 'date',
    default: () => new Date(),
    required: false,
    description: 'The date when the record was created',
  })
  createdAt?: Date;

  @property({
    type: 'date',
    default: () => new Date(),
    required: false,
    description: 'The date when the record was updated',
  })
  updatedAt?: Date;

  constructor(data?: Partial<TimeStamp>) {
    super(data);
  }
}

export interface TimeStampRelations {
  // describe navigational properties here
}

export type TimeStampWithRelations = TimeStamp & TimeStampRelations;
