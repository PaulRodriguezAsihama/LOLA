import {inject} from '@loopback/core';
import {PgDataSource} from '../datasources';
import {UserChannel, UserChannelRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';

export class UserChannelRepository extends BaseRepository<
  UserChannel,
  typeof UserChannel.prototype.id,
  UserChannelRelations
> {
  constructor(
    @inject('datasources.pg') dataSource: PgDataSource,
  ) {
    super(UserChannel, dataSource);
  }
}
