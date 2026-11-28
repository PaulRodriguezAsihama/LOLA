import {SchemaObject} from 'ajv';
import {ChannelModel, channelSchema} from './channel.schema';
import {LocationModel, locationSchema} from './location.schema';

export interface CompanyModel {
  name?: string;
  description?: string;
  teamDescription?: string;
  channels?: ChannelModel[];
  location?: LocationModel;
}

export const companySchema: SchemaObject = {
  type: 'object',
  additionalProperties: false,
  properties: {
    name: {
      type: 'string',
      maxLength: 64,
    },
    description: {
      type: 'string',
      maxLength: 600,
    },
    teamDescription: {
      type: 'string',
      maxLength: 255,
    },
    channels: {
      type: 'array',
      items: channelSchema,
    },
    location: locationSchema,
  },
}

export const fullCompanySchema: SchemaObject = {
  type: 'object',
  properties: {
    ...companySchema.properties,
    channels: {
      type: 'array',
      minItems: 2
    },
    locations: {
      type: 'array',
      minItems: 1
    },
    teamMembers: {
      type: 'array',
      minItems: 1
    },
    companyFileStorages: {
      type: 'array',
      minItems: 2
    },
  },
  required: ['name', 'description', 'teamDescription', 'channels', 'locations', 'teamMembers', 'companyFileStorages'],
  errorMessage: {
    properties: {
      name: 'El nombre de la empresa es obligatorio',
      description: 'El subtítulo descriptivo de la empresa es obligatorio',
      teamDescription: 'El texto de "nuestro equipo" es obligatorio',
      channels: 'Ingrese al menos dos contactos de la empresa',
      locations: 'La ubicación de la empresa es obligatorio',
      teamMembers: 'Ingrese al menos un miembro de equipo de la empresa',
      companyFileStorages: 'Se requieren las fotos de "acerca de nosotros" y la de contactos'
    },
    required: {
      channels: 'Ingrese al menos dos contactos de la empresa',
      locations: 'La ubicación de la empresa es obligatorio',
      teamMembers: 'Ingrese al menos un miembro de equipo de la empresa',
      companyFileStorages: 'Se requieren las fotos de "acerca de nosotros" y la de contactos'
    }
  }
}
