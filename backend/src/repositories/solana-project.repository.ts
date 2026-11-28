import {inject} from '@loopback/core';
import {PgDataSource} from '../datasources';
import {SolanaProject, SolanaProjectRelations} from '../models';
import {BaseRepository} from '../utils/base.repository';

export class SolanaProjectRepository extends BaseRepository<
  SolanaProject,
  typeof SolanaProject.prototype.id,
  SolanaProjectRelations
> {
  constructor(
    @inject('datasources.pg') dataSource: PgDataSource,
  ) {
    super(SolanaProject, dataSource);
  }
}
