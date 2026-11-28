import {belongsTo, model, property} from '@loopback/repository';
import {Company, CompanyWithRelations} from './company.model';
import {TimeStamp} from './time-stamp.model';
import {User, UserWithRelations} from './user.model';

@model({
  description: 'TeamMember model to save the team of a company',
  settings: {
    forceId: false,
    foreignKeys: {
      user: {
        name: 'fk_teammember_user',
        foreignKey: 'userid',
        entityKey: 'id',
        entity: 'User',
      },
      company: {
        name: 'fk_company_company',
        foreignKey: 'companyid',
        entityKey: 'id',
        entity: 'Company',
      },
    }
  },
})
export class TeamMember extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'TeamMember id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    description: 'The member position in the company',
    postgresql: {
      dataType: 'varchar',
      dataLength: 64
    }
  })
  position: string;

  @property({
    type: 'string',
    required: true,
    description: 'The member main experience',
    postgresql: {
      dataType: 'varchar',
      dataLength: 255
    }
  })
  experience: string;

  @property({
    type: 'boolean',
    required: true,
    default: true,
    description: 'True if team member user was created, false if was selected',
  })
  isCreated: boolean;

  @belongsTo(() => Company, {}, {postgresql: {dataType: 'uuid'}})
  companyId: string;

  @belongsTo(() => User, {}, {postgresql: {dataType: 'uuid'}})
  userId: string;

  constructor(data?: Partial<TeamMember>) {
    super(data);
  }
}

export interface TeamMemberRelations {
  company: CompanyWithRelations;
  user: UserWithRelations;
}

export type TeamMemberWithRelations = TeamMember & TeamMemberRelations;
