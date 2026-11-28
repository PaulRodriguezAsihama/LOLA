import {hasMany, model, property} from '@loopback/repository';
import {CompanyLocation} from './company-location.model';
import {Company, CompanyWithRelations} from './company.model';
import {ProjectLocation} from './project-location.model';
import {Project, ProjectWithRelations} from './project.model';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Location model to save an address with ccoordinates',
  settings: {
    forceId: false,
  },
})
export class Location extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'Location id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    description: 'Location longitude coordinates',
    postgresql: {
      dataType: 'numeric',
      dataPrecision: 11,
      dataScale: 7
    }
  })
  lng: string;

  @property({
    type: 'string',
    required: true,
    description: 'Location latitude coordinates',
    postgresql: {
      dataType: 'numeric',
      dataPrecision: 11,
      dataScale: 7
    }
  })
  lat: string;

  @property({
    type: 'string',
    description: 'An readable address',
    postgresql: {
      dataType: 'varchar',
      dataLength: 255
    }
  })
  address?: string;

  @hasMany(() => Company, {through: {model: () => CompanyLocation}})
  companies?: Company[];

  @hasMany(() => Project, {through: {model: () => ProjectLocation}})
  projects?: Project[];

  constructor(data?: Partial<Location>) {
    super(data);
  }
}

export interface LocationRelations {
  companies?: CompanyWithRelations[];
  projects?: ProjectWithRelations[];
}

export type LocationWithRelations = Location & LocationRelations;
