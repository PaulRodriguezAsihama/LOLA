import {hasMany, model, property} from '@loopback/repository';
import {Project, ProjectWithRelations} from './project.model';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'ColorPalette model to save the color palettes for a sublanding project page',
  settings: {
    forceId: false,
  },
})
export class ColorPalette extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'Color palette id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    description: 'Primary color on Hexadecimal: #RRGGBBAA',
    postgresql: {
      dataType: 'varchar',
      dataLength: 9
    }
  })
  primary: string;

  @property({
    type: 'string',
    required: true,
    description: 'Secondary color on Hexadecimal: #RRGGBBAA',
    postgresql: {
      dataType: 'varchar',
      dataLength: 9
    }
  })
  secondary: string;

  @property({
    type: 'string',
    required: true,
    description: 'Tertiary color on Hexadecimal: #RRGGBBAA',
    postgresql: {
      dataType: 'varchar',
      dataLength: 9
    }
  })
  tertiary: string;

  @property({
    type: 'string',
    required: true,
    description: 'Quaternary color on Hexadecimal: #RRGGBBAA',
    postgresql: {
      dataType: 'varchar',
      dataLength: 9
    }
  })
  quaternary: string;

  @property({
    type: 'string',
    description: 'Background color on Hexadecimal: #RRGGBBAA',
    postgresql: {
      dataType: 'varchar',
      dataLength: 9
    }
  })
  background: string;

  @property({
    type: 'string',
    description: 'Sections color on Hexadecimal: #RRGGBBAA',
    postgresql: {
      dataType: 'varchar',
      dataLength: 9
    }
  })
  sections: string;

  @hasMany(() => Project)
  projects?: Project[];

  constructor(data?: Partial<ColorPalette>) {
    super(data);
  }
}

export interface ColorPaletteRelations {
  projects?: ProjectWithRelations[];
}

export type ColorPaletteWithRelations = ColorPalette & ColorPaletteRelations;
