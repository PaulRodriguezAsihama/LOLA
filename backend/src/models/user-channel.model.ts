import {model, property} from '@loopback/repository';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'User and Channel through model',
  settings: {
    forceId: false,
    foreignKeys: {
      user: {
        name: 'fk_userchannel_user',
        foreignKey: 'userid',
        entityKey: 'id',
        entity: 'User',
      },
      channel: {
        name: 'fk_userchannel_channel',
        foreignKey: 'channelid',
        entityKey: 'id',
        entity: 'Channel',
      },
    }
  },
})
export class UserChannel extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'UserChannel id',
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
  userId: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {
      dataType: 'uuid',
    },
  })
  channelId: string;

  constructor(data?: Partial<UserChannel>) {
    super(data);
  }
}

export interface UserChannelRelations {
  // describe navigational properties here
}

export type UserChannelWithRelations = UserChannel & UserChannelRelations;
