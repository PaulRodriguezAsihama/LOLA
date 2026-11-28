import {UserWithRelations} from '@loopback/authentication-jwt';
import {belongsTo, model, property} from '@loopback/repository';
import {TimeStamp} from './time-stamp.model';
import {User} from './user.model';

@model({
  description: 'Wallet model to save user wallet addresses',
  settings: {
    forceId: false,
    foreignKeys: {
      user: {
        name: 'fk_wallet_user',
        foreignKey: 'userid',
        entityKey: 'id',
        entity: 'User',
      },
    },
  },
})
export class Wallet extends TimeStamp {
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
    required: true,
    description: 'Wallet unique address',
    index: {
      unique: true,
    }
  })
  address: string;

  @belongsTo(() => User, {}, {postgresql: {dataType: 'uuid'}})
  userId: string;

  constructor(data?: Partial<Wallet>) {
    super(data);
  }
}

export interface WalletRelations {
  user?: UserWithRelations;
}

export type WalletWithRelations = Wallet & WalletRelations;
