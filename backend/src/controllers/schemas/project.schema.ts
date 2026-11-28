import {SchemaObject} from 'ajv';
import {fullCampaignSchema} from './campaign.schema';
import {fullCompanySchema} from './company.schema';
import {LocationModel, locationSchema} from './location.schema';
import {fullTokenSchema} from './token.schema';

export interface UpdateProjectModel {
  headerTitle?: string;
  headerSubtitle?: string;
  descrTitle?: string;
  descrSubtitle?: string;
  descrVideoLink?: string;
  isPermanent?: boolean;
  auditsDescription?: string;
  newsSubtitle?: string;
  colorPaletteId?: string;
  fontId?: string;
  tags?: string[];
  recoveryWallet?: string;
  paymentWallet?: string;
  location?: LocationModel;
}

export const updateProjectSchema: SchemaObject = {
  type: 'object',
  additionalProperties: false,
  properties: {
    headerTitle: {type: 'string', maxLength: 64},
    headerSubtitle: {type: 'string', maxLength: 255},
    descrTitle: {type: 'string', maxLength: 64},
    descrSubtitle: {type: 'string', maxLength: 600},
    descrVideoLink: {type: 'string', maxLength: 255},
    isPermanent: {type: 'boolean'},
    auditsDescription: {type: 'string', nullable: true, maxLength: 255},
    newsSubtitle: {type: 'string', maxLength: 255},
    colorPaletteId: {type: 'string', format: 'uuid'},
    fontId: {type: 'string', format: 'uuid'},
    tags: {type: 'array', items: {type: 'string', maxLength: 64}},
    recoveryWallet: {type: 'string'},
    //paymentWallet: {type: 'string'},
    location: locationSchema,
  },
}

export const fullProjectSchema = (isPermanent: boolean): SchemaObject => ({
  type: 'object',
  properties: {
    ...updateProjectSchema.properties,
    tags: {
      type: 'array',
      minItems: 1
    },
    locations: {
      type: 'array',
      minItems: 1
    },
    company: fullCompanySchema,
    projectFileStorages: {
      type: 'array',
      minItems: 4
    },
    campaigns: {
      type: 'array',
      minItems: 1,
      items: fullCampaignSchema(isPermanent)
    },
    tokens: {
      type: 'array',
      minItems: 1,
      items: fullTokenSchema
    }
  },
  required: ['headerTitle', 'headerSubtitle', 'descrTitle', 'descrSubtitle', 'descrVideoLink', 'isPermanent', 'newsSubtitle', 'colorPaletteId', 'fontId', 'tags', 'recoveryWallet', 'locations', 'company', 'projectFileStorages', 'tokens'],
  errorMessage: {
    properties: {
      headerTitle: 'El título del proyecto es obligatorio',
      headerSubtitle: 'El subtítulo del proyecto es obligatorio',
      descrTitle: 'El título de la descripción del proyecto es obligatorio',
      descrSubtitle: 'El subtítulo del proyecto es obligatorio',
      descrVideoLink: 'El video de descripción del proyecto es obligatorio',
      isPermanent: 'El tipo de proyecto es obligatorio',
      newsSubtitle: 'El subtítulo de la sección noticias es obligatorio',
      colorPaletteId: 'Elija una paleta de colores',
      fontId: 'Elija un tipo de letra',
      tags: 'Agrege al menos una etiqueta al proyecto',
      recoveryWallet: 'El wallet de recaudación del proyecto es obligatorio',
      locations: 'La ubicación del proyecto es obligatoria',
      projectFileStorages: 'Las imágenes de cabecera, noticias, ventas y el paper son obligatorios',
      audits: 'El proyecto debe tener al menos un audit',
    },
    required: {
      locations: 'La ubicación del proyecto es obligatoria',
      company: 'La empresa es obligatoria',
      projectFileStorages: 'Las imágenes de cabecera, noticias, ventas y el paper son obligatorios',
      audits: 'El proyecto debe tener al menos un audit',
    }
  }
})
