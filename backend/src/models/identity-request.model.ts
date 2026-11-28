import {UserWithRelations} from '@loopback/authentication-jwt';
import {belongsTo, hasMany, model, property} from '@loopback/repository';
import {DocumentType, VerificationState} from '../enums';
import {IdentityFile, IdentityFileWithRelations} from './identity-file.model';
import {TimeStamp} from './time-stamp.model';
import {User} from './user.model';

@model({
  description: 'Identity request model to save user verificadion document',
  settings: {
    forceId: false,
    foreignKeys: {
      user: {
        name: 'fk_identity_user',
        foreignKey: 'userid',
        entityKey: 'id',
        entity: 'User',
      },
    },
  },
})
export class IdentityRequest extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'IdentityRequest id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    description: 'The document type that can be one of:' + Object.values(DocumentType),
    postgresql: {
      dataType: 'varchar',
      dataLength: 16
    },
    jsonSchema: {
      enum: Object.values(DocumentType)
    }
  })
  documentType: DocumentType;

  @property({
    type: 'string',
    required: true,
    description: 'The document number',
    postgresql: {
      dataType: 'varchar',
      dataLength: 16
    },
    jsonSchema: {
      maxLength: 16
    }
  })
  documentNumber: string;

  @property({
    type: 'string',
    default: VerificationState.PENDING,
    description: 'The state of the verification that can be one of:' + Object.values(VerificationState),
    postgresql: {
      dataType: 'varchar',
      dataLength: 16
    },
    jsonSchema: {
      enum: Object.values(VerificationState)
    }
  })
  state: VerificationState;

  @property({
    type: 'string',
    description: 'A comment for the identity request, mostly a rejection reason',
    postgresql: {
      dataType: 'varchar',
      dataLength: 255
    },
  })
  comment?: string;

  @belongsTo(() => User, {}, {postgresql: {dataType: 'uuid'}})
  userId: string;

  @hasMany(() => IdentityFile)
  identityFiles: IdentityFile[];

  constructor(data?: Partial<IdentityRequest>) {
    super(data);
  }
}

export interface IdentityRequestRelations {
  user: UserWithRelations;
  identityFiles: IdentityFileWithRelations[];
}

export type IdentityRequestWithRelations = IdentityRequest & IdentityRequestRelations;
