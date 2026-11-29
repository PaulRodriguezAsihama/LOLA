import {belongsTo, model, property} from '@loopback/repository';
import {TimeStamp} from './time-stamp.model';
import {User, UserWithRelations} from './user.model';

@model({
  description: 'User credential model where the credentials are stored',
  settings: {
    forceId: false,
    // Never serialize the bcrypt hash in API responses (including `include`
    // of the `userCredentials` relation). Code can still read `.password`.
    hiddenProperties: ['password'],
    foreignKeys: {
      user: {
        name: 'fk_user',
        foreignKey: 'userid',
        entityKey: 'id',
        entity: 'User',
      },
    },
  },
})
export class UserCredential extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    description: 'User credential id',
    generated: true,
    useDefaultIdType: false,
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    description: 'password of the user',
    postgresql: {
      dataType: 'varchar',
      length: 64,
    },
  })
  password: string;

  @property({
    type: 'boolean',
    required: true,
    description: 'whether this user is logged with google',
    default: false,
  })
  isGoogleLogin: boolean;

  @property({
    type: 'boolean',
    description: 'status of the user credential',
    default: true,
  })
  active?: boolean;

  @belongsTo(() => User, {}, {postgresql: {dataType: 'uuid'}})
  userId: string;

  constructor(data?: Partial<UserCredential>) {
    super(data);
  }
}

export interface UserCredentialRelations {
  user: UserWithRelations;
}

export type UserCredentialWithRelations = UserCredential & UserCredentialRelations;
