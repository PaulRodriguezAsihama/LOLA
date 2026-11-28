/**
 * Campaign Template API client for E2E tests.
 * Real backend: CampaignTemplateController
 * Endpoints: POST /campaign-templates, POST /campaign-templates/{templateId}/versions
 */

import { withAuth } from './client';
import { CAMPAIGN_TEMPLATE, POLICY_CONFIG } from '../fixtures/test-data';

export interface CreateTemplateInput {
  templateId: string;
  name: string;
  description?: string;
  campaignType: string;
  configuration: Record<string, any>;
  policyBindings?: Record<string, any>;
  metadata?: Record<string, any>;
}

export interface CampaignTemplateResponse {
  id: string;
  templateId: string;
  name: string;
  description?: string;
  campaignType: string;
  version: number;
  configuration: Record<string, any>;
  policyBindings?: Record<string, any>;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

/**
 * Register a new campaign template.
 * POST /campaign-templates
 * Auth: ADM, SUPER
 */
export async function createCampaignTemplate(
  token: string,
  input: CreateTemplateInput
): Promise<CampaignTemplateResponse> {
  const api = withAuth(token);
  const response = await api.post('/campaign-templates', input);
  return response.data as CampaignTemplateResponse;
}

/**
 * Register the default E2E campaign template if it doesn't exist.
 * Safe to call on every global setup — backend should handle duplicates.
 */
export async function registerDefaultTemplate(token: string): Promise<void> {
  try {
    await createCampaignTemplate(token, {
      templateId: CAMPAIGN_TEMPLATE.templateId,
      name: CAMPAIGN_TEMPLATE.name,
      description: 'E2E test campaign template for equity campaigns',
      campaignType: CAMPAIGN_TEMPLATE.type,
      configuration: {
        minFundingGoalBps: POLICY_CONFIG.softCapBps,
        maxFundingGoalBps: POLICY_CONFIG.hardCapBps,
        collateralRatioBps: POLICY_CONFIG.collateralRatioBps,
        returnPolicy: POLICY_CONFIG.returnPolicy,
        closurePolicy: POLICY_CONFIG.closurePolicy,
        accessPolicy: POLICY_CONFIG.accessPolicy,
        failPolicy: POLICY_CONFIG.failPolicy,
      },
      policyBindings: {
        policyId: POLICY_CONFIG.policyId,
        policyVersion: POLICY_CONFIG.version,
      },
      metadata: {
        source: 'e2e-global-setup',
        environment: 'test',
      },
    });
    console.log(`[Setup] Campaign template registered: ${CAMPAIGN_TEMPLATE.templateId}`);
  } catch (error: any) {
    // If it already exists, that's fine
    if (error.response?.status === 409 || error.response?.status === 400) {
      console.log(`[Setup] Campaign template already exists: ${CAMPAIGN_TEMPLATE.templateId}`);
    } else {
      console.warn(`[Setup] WARNING: Could not register campaign template: ${error.message}`);
    }
  }
}
