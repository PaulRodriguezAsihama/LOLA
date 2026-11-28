import {inject} from '@loopback/core';
import {PgDataSource} from '../datasources';
import {SolanaCollateral, SolanaCollateralRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';

export class SolanaCollateralRepository extends BaseRepository<
  SolanaCollateral,
  typeof SolanaCollateral.prototype.id,
  SolanaCollateralRelations
> {
  constructor(
    @inject('datasources.pg') dataSource: PgDataSource,
  ) {
    super(SolanaCollateral, dataSource);
  }
}
