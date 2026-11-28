import {UserWithRelations} from '@loopback/authentication-jwt';
import {hasMany, model, property} from '@loopback/repository';
import {CompanyChannel} from './company-channel.model';
import {Company, CompanyWithRelations} from './company.model';
import {TimeStamp} from './time-stamp.model';
import {UserChannel} from './user-channel.model';
import {User} from './user.model';

@model({
  description: 'Channel model to save contact data like email address and social media',
  settings: {
    forceId: false,
  },
})
export class Channel extends TimeStamp {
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
    description: 'The channel type, it can be any',
    postgresql: {
      dataType: 'varchar',
      dataLength: 32
    }
  })
  type: string;

  @property({
    type: 'string',
    required: true,
    description: 'The channel content',
    postgresql: {
      dataType: 'varchar',
      dataLength: 255
    }
  })
  content: string;

  @hasMany(() => User, {through: {model: () => UserChannel}})
  users?: User[];

  @hasMany(() => Company, {through: {model: () => CompanyChannel}})
  companies?: Company[];

  constructor(data?: Partial<Channel>) {
    super(data);
  }
}

export interface ChannelRelations {
  users?: UserWithRelations[];
  companies?: CompanyWithRelations[];
}

export type ChannelWithRelations = Channel & ChannelRelations;
