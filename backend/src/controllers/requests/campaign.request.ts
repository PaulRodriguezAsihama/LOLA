import {RequestBodyObject} from '@loopback/rest';
import {campaignSchema} from '../schemas/campaign.schema';

export const PatchCampaignRequest: RequestBodyObject = {
  description: 'Data to update',
  required: true,
  content: {
    'application/json': {
      schema: campaignSchema
    }
  }
}
