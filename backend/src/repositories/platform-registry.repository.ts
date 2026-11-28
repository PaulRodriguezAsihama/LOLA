import {inject} from '@loopback/core';
import {PgDataSource} from '../datasources';
import {PlatformRegistry, PlatformRegistryRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';

export class PlatformRegistryRepository extends BaseRepository<
  PlatformRegistry,
  typeof PlatformRegistry.prototype.id,
  PlatformRegistryRelations
> {
  constructor(
    @inject('datasources.pg') dataSource: PgDataSource,
  ) {
    super(PlatformRegistry, dataSource);
  }
}
