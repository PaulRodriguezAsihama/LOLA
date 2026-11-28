import {
  Filter,
  repository
} from '@loopback/repository';
import {
  get,
  getModelSchemaRef,
  param,
  response
} from '@loopback/rest';
import {Font} from '../models';
import {FontRepository} from '../repositories';
import {Paginated} from '../types/general';
import {paginatedResponse} from './responses/response';

export class FontController {
  constructor(
    @repository(FontRepository)
    public fontRepository: FontRepository,
  ) { }

  @get('/fonts')
  @response(200, {
    description: 'Array of Font model instances',
    content: {
      'application/json': {
        schema: paginatedResponse(getModelSchemaRef(Font))
      },
    },
  })
  async find(
    @param.filter(Font, {exclude: 'include'}) filter?: Filter<Font>,
  ): Promise<Paginated<Font>> {
    const data = await this.fontRepository.findWithCount(filter);
    return {
      count: data.count,
      data: data.data,
      pageSize: filter?.limit,
    }
  }
}
