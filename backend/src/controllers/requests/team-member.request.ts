import {RequestBodyObject} from '@loopback/rest';
import {newTeamMemberSchema, selectTeamMemberSchema, updateSelectTeamMemberSchema} from '../schemas/team-member.chema';

export const NewTeamMemberRequest: RequestBodyObject = {
  description: 'New team member with all data',
  required: true,
  content: {
    'multipart/form-data': {
      'x-parser': 'stream',
      schema: {
        type: 'object',
        properties: {
          teamMemberData: newTeamMemberSchema,
          profileImage: {
            type: 'string',
            format: 'binary'
          },
        }
      }
    }
  }
}

export const SelectTeamMemberRequest: RequestBodyObject = {
  description: 'New team member with all data',
  required: true,
  content: {
    'multipart/form-data': {
      'x-parser': 'stream',
      schema: {
        type: 'object',
        properties: {
          teamMemberData: selectTeamMemberSchema,
          profileImage: {
            type: 'string',
            format: 'binary'
          },
        }
      }
    }
  }
}

export const UpdateTeamMemberRequest: RequestBodyObject = {
  description: 'Update team member data',
  required: true,
  content: {
    'application/json': {
      schema: newTeamMemberSchema
    }
  }
}

export const UpdateSelectedTeamMemberRequest: RequestBodyObject = {
  description: 'Update selected team member data',
  required: true,
  content: {
    'application/json': {
      schema: updateSelectTeamMemberSchema
    }
  }
}
