import {belongsTo, model, property} from '@loopback/repository';
import {VerificationFileType} from '../enums';
import {FileStorage, FileStorageWithRelations} from './file-storage.model';
import {IdentityRequest, IdentityRequestWithRelations} from './identity-request.model';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Identity request files to save the document and selfie',
  settings: {
    forceId: false,
    foreignKeys: {
      identityRequest: {
        name: 'fk_identityfile_identityrequest',
        foreignKey: 'identityrequestid',
        entityKey: 'id',
        entity: 'IdentityRequest',
      },
      fileStorage: {
        name: 'fk_identityfile_filestorage',
        foreignKey: 'filestorageid',
        entityKey: 'id',
        entity: 'FileStorage',
      },
    },
  },
})
export class IdentityFile extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'IdentityFile id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    description: 'An tag for the identity file that can be one of:' + Object.values(VerificationFileType),
    postgresql: {
      dataType: 'varchar',
      dataLength: 16
    },
    jsonSchema: {
      enum: Object.values(VerificationFileType)
    }
  })
  tag?: VerificationFileType;

  @belongsTo(() => IdentityRequest, {}, {postgresql: {dataType: 'uuid'}})
  identityRequestId: string;

  @belongsTo(() => FileStorage, {}, {postgresql: {dataType: 'uuid'}})
  fileStorageId: string;

  constructor(data?: Partial<IdentityFile>) {
    super(data);
  }
}

export interface IdentityFileRelations {
  identityRequest: IdentityRequestWithRelations;
  fileStorage: FileStorageWithRelations;
}

export type IdentityFileWithRelations = IdentityFile & IdentityFileRelations;
