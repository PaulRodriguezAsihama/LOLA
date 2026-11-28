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
import {ColorPalette} from '../models';
import {ColorPaletteRepository} from '../repositories';
import {Paginated} from '../types/general';
import {paginatedResponse} from './responses/response';

export class ColorPaletteController {
  constructor(
    @repository(ColorPaletteRepository)
    public colorPaletteRepository: ColorPaletteRepository,
  ) { }

  @get('/color-palettes')
  @response(200, {
    description: 'Array of ColorPalette model instances',
    content: {
      'application/json': {
        schema: paginatedResponse(getModelSchemaRef(ColorPalette))
      },
    },
  })
  async find(
    @param.filter(ColorPalette, {exclude: 'include'}) filter?: Filter<ColorPalette>,
  ): Promise<Paginated<ColorPalette>> {
    const data = await this.colorPaletteRepository.findWithCount(filter);
    return {
      count: data.count,
      data: data.data,
      pageSize: filter?.limit,
    }
  }
}
