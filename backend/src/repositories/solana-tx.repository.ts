import {inject} from '@loopback/core';
import {PgDataSource} from '../datasources';
import {SolanaTx, SolanaTxRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';

export class SolanaTxRepository extends BaseRepository<
  SolanaTx,
  typeof SolanaTx.prototype.id,
  SolanaTxRelations
> {
  constructor(
    @inject('datasources.pg') dataSource: PgDataSource,
  ) {
    super(SolanaTx, dataSource);
  }
}
