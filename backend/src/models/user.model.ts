import {belongsTo, hasMany, model, property} from '@loopback/repository';
import {UserRole} from '../enums';
import {Channel, ChannelWithRelations} from './channel.model';
import {Company, CompanyWithRelations} from './company.model';
import {Country, CountryWithRelations} from './country.model';
import {FileStorage, FileStorageWithRelations} from './file-storage.model';
import {IdentityRequest, IdentityRequestWithRelations} from './identity-request.model';
import {TeamMember, TeamMemberWithRelations} from './team-member.model';
import {TimeStamp} from './time-stamp.model';
import {UserChannel} from './user-channel.model';
import {UserCredential, UserCredentialWithRelations} from './user-credential.model';
import {Wallet, WalletWithRelations} from './wallet.model';

@model({
  description: 'User model',
  settings: {
    forceId: false,
    foreignKeys: {
      profile: {
        name: 'fk_user_profile',
        foreignKey: 'profileid',
        entityKey: 'id',
        entity: 'FileStorage',
      },
      country: {
        name: 'fk_user_country',
        foreignKey: 'countryid',
        entityKey: 'id',
        entity: 'Country',
      },
    },
  },
})
export class User extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'User id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    description: 'The first name of the user',
    required: false,
    postgresql: {
      dataType: 'varchar',
      dataLength: 64,
    },
    jsonSchema: {
      pattern: "^[ÁÉÍÓÚáéíóúñÑA-Za-z ]+$",
      maxLength: 64,
      errorMessage: {
        "pattern": "El nombre solo debería contener letras y espacios"
      }
    }
  })
  name?: string;

  @property({
    type: 'string',
    description: 'The last name of the user',
    required: false,
    postgresql: {
      dataType: 'varchar',
      dataLength: 64,
    },
    jsonSchema: {
      pattern: "^[ÁÉÍÓÚáéíóúñÑA-Za-z ]+$",
      maxLength: 64,
      errorMessage: {
        "pattern": "El apellido solo debería contener letras y espacios"
      }
    }
  })
  lastName?: string;

  @property({
    type: 'string',
    description: 'The home address of the user',
    required: false,
    postgresql: {
      dataType: 'varchar',
      dataLength: 128,
    },
  })
  homeAddress?: string;

  @property({
    type: 'string',
    description: 'The country region of the user',
    required: false,
    postgresql: {
      dataType: 'varchar',
      dataLength: 32,
    },
    jsonSchema: {
      maxLength: 32
    }
  })
  region?: string;

  @property({
    type: 'string',
    description: 'The phone number of the user',
    required: false,
    postgresql: {
      dataType: 'varchar',
      dataLength: 32,
    },
    jsonSchema: {
      maxLength: 32
    }
  })
  phone?: string;

  @property({
    type: 'string',
    required: true,
    description: 'The email of the user',
    postgresql: {
      dataType: 'varchar',
      dataLength: 100,
    },
    index: {
      unique: true,
    },
    jsonSchema: {
      format: 'email',
      maxLength: 100,
    },
  })
  email: string;

  @property({
    type: 'string',
    description: 'The user role, it can be one of: ' + Object.values(UserRole),
    postgresql: {
      dataType: 'varchar',
      dataLength: 20,
    },
    enum: Object.values(UserRole),
    default: UserRole.USER,
  })
  role: string;

  @property({
    type: 'boolean',
    required: false,
    default: false,
    description: 'Whether the user has verified their email',
  })
  emailVerified: boolean;

  @property({
    type: 'boolean',
    required: false,
    default: false,
    description: 'Whether the user is blocked and cannot login',
  })
  blocked: boolean;

  @hasMany(() => UserCredential)
  userCredentials: UserCredential[];

  @belongsTo(() => FileStorage, {}, {postgresql: {dataType: 'uuid'}})
  profileId?: string;

  @belongsTo(() => Country, {}, {postgresql: {dataType: 'uuid'}})
  countryId?: string;

  @hasMany(() => IdentityRequest)
  identityRequests?: IdentityRequest[];

  @hasMany(() => Company)
  companies?: Company[];

  @hasMany(() => TeamMember)
  teamMembers?: TeamMember[];

  @hasMany(() => Channel, {through: {model: () => UserChannel}})
  channels?: Channel[];

  @hasMany(() => Wallet)
  wallets: Wallet[];

  constructor(data?: Partial<User>) {
    super(data);
  }
}

export interface UserRelations {
  userCredentials: UserCredentialWithRelations[];
  profile?: FileStorageWithRelations;
  country?: CountryWithRelations;
  identityRequests?: IdentityRequestWithRelations[];
  companies?: CompanyWithRelations[];
  teamMembers?: TeamMemberWithRelations[];
  channels?: ChannelWithRelations[];
  wallets?: WalletWithRelations[];
}

export type UserWithRelations = User & UserRelations;
