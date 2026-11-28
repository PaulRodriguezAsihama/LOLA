import {RequestBodyObject} from '@loopback/rest';
import {milestoneSchema} from '../schemas/milestone.schema';

export const MilestoneRequest = (required: boolean): RequestBodyObject => ({
  description: 'Data to create',
  required: true,
  content: {
    'application/json': {
      schema: milestoneSchema(required)
    }
  }
})
