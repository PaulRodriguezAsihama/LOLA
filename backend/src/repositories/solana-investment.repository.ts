import {inject} from '@loopback/core';
import {PgDataSource} from '../datasources';
import {SolanaInvestment, SolanaInvestmentRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';

export class SolanaInvestmentRepository extends BaseRepository<
  SolanaInvestment,
  typeof SolanaInvestment.prototype.id,
  SolanaInvestmentRelations
> {
  constructor(
    @inject('datasources.pg') dataSource: PgDataSource,
  ) {
    super(SolanaInvestment, dataSource);
  }
}
