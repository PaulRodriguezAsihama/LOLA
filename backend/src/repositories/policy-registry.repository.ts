import {inject} from '@loopback/core';
import {PgDataSource} from '../datasources';
import {PolicyRegistry, PolicyRegistryRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';

export class PolicyRegistryRepository extends BaseRepository<
  PolicyRegistry,
  typeof PolicyRegistry.prototype.id,
  PolicyRegistryRelations
> {
  constructor(
    @inject('datasources.pg') dataSource: PgDataSource,
  ) {
    super(PolicyRegistry, dataSource);
  }
}
