import {UserWithRelations} from '@loopback/authentication-jwt';
import {belongsTo, hasMany, model, property} from '@loopback/repository';
import {Channel, ChannelWithRelations} from './channel.model';
import {CompanyChannel} from './company-channel.model';
import {CompanyFileStorage, CompanyFileStorageWithRelations} from './company-file-storage.model';
import {CompanyLocation} from './company-location.model';
import {Location, LocationWithRelations} from './location.model';
import {Project, ProjectWithRelations} from './project.model';
import {TeamMember, TeamMemberWithRelations} from './team-member.model';
import {TimeStamp} from './time-stamp.model';
import {User} from './user.model';

@model({
  description: 'Project model to save the main data',
  settings: {
    forceId: false,
    foreignKeys: {
      user: {
        name: 'fk_company_user',
        foreignKey: 'userid',
        entityKey: 'id',
        entity: 'User',
      },
    }
  },
})
export class Company extends TimeStamp {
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
    type: 'string',
    description: 'The name of the company',
    postgresql: {
      dataType: 'varchar',
      dataLength: 64
    }
  })
  name?: string;

  @property({
    type: 'string',
    description: 'Description of the company for sublanding page',
    postgresql: {
      dataType: 'varchar',
      dataLength: 600
    }
  })
  description?: string;

  @property({
    type: 'string',
    description: 'Description of team section for sublanding page',
    postgresql: {
      dataType: 'varchar',
      dataLength: 255
    }
  })
  teamDescription?: string;

  @hasMany(() => Project)
  projects?: Project[];

  @hasMany(() => Location, {through: {model: () => CompanyLocation}})
  locations: Location[];

  @belongsTo(() => User, {}, {postgresql: {dataType: 'uuid'}})
  userId: string;

  @hasMany(() => TeamMember)
  teamMembers?: TeamMember[];

  @hasMany(() => Channel, {through: {model: () => CompanyChannel}})
  channels?: Channel[];

  @hasMany(() => CompanyFileStorage)
  companyFileStorages?: CompanyFileStorage[];

  constructor(data?: Partial<Company>) {
    super(data);
  }
}

export interface CompanyRelations {
  projects?: ProjectWithRelations[];
  locations?: LocationWithRelations[];
  user: UserWithRelations;
  teamMembers?: TeamMemberWithRelations[];
  channels?: ChannelWithRelations[];
  companyFileStorages?: CompanyFileStorageWithRelations[];
}

export type CompanyWithRelations = Company & CompanyRelations;
