import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {repository} from '@loopback/repository';
import {get, HttpErrors, post, requestBody} from '@loopback/rest';
import {DataSource} from '@loopback/repository';
import {SolanaCampaignRepository} from '../repositories';
import {SolanaProjectRepository} from '../repositories';
import {SolanaInvestmentRepository} from '../repositories';
import {SolanaCollateralRepository} from '../repositories';
import {SolanaTxRepository} from '../repositories';
import {ProjectRepository} from '../repositories';

export class TestDataCleanupController {
  constructor(
    @repository(SolanaCampaignRepository)
    private solanaCampaignRepository: SolanaCampaignRepository,

    @repository(SolanaProjectRepository)
    private solanaProjectRepository: SolanaProjectRepository,

    @repository(SolanaInvestmentRepository)
    private solanaInvestmentRepository: SolanaInvestmentRepository,

    @repository(SolanaCollateralRepository)
    private solanaCollateralRepository: SolanaCollateralRepository,

    @repository(SolanaTxRepository)
    private solanaTxRepository: SolanaTxRepository,

    @repository(ProjectRepository)
    private projectRepository: ProjectRepository,
  ) { }

  @authenticate('jwt')
  @authorize({
    allowedRoles: ['SUPER']
  })
  @get('/solana-campaigns/admin/test-data/campaigns', {
    summary: 'List test/E2E campaigns marked for cleanup',
    responses: {
      '200': {
        description: 'Array of test campaigns',
        content: {
          'application/json': {
            schema: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: {type: 'string'},
                  campaignId: {type: 'string'},
                  name: {type: 'string'},
                  projectId: {type: 'string'},
                  isTest: {type: 'boolean'},
                }
              }
            }
          }
        }
      }
    }
  })
  async listTestCampaigns(): Promise<any> {
    const campaigns = await this.solanaCampaignRepository.find({
      where: {isTest: true},
      order: ['name'],
    });

    const result = campaigns.map(c => ({
      id: c.id,
      campaignId: c.campaignId,
      name: c.name,
      projectId: c.projectId,
      isTest: c.isTest,
    }));

    return result;
  }

  @authenticate('jwt')
  @authorize({
    allowedRoles: ['SUPER']
  })
  @post('/solana-campaigns/admin/test-data/campaigns/delete', {
    summary: 'Delete test/E2E campaigns with given IDs',
    responses: {
      '200': {
        description: 'Delete result with counts',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                deletedCampaigns: {type: 'integer'},
                deletedInvestments: {type: 'integer'},
                deletedCollaterals: {type: 'integer'},
                deletedTx: {type: 'integer'},
                deletedProjects: {type: 'integer'},
                reason: {type: 'string'},
              }
            }
          }
        }
      },
      '403': {
        description: 'Forbidden - not SUPER role'
      },
      '409': {
        description: 'Conflict - some campaigns are not marked as test'
      }
    }
  })
  async deleteTestCampaigns(
    @requestBody({
      description: 'Campaign IDs to delete and reason',
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['campaignIds', 'reason'],
            properties: {
              campaignIds: {type: 'array', items: {type: 'string'}},
              reason: {type: 'string'},
            }
          }
        }
      }
    })
    body: {campaignIds: string[], reason: string},
  ): Promise<any> {
    const {campaignIds, reason} = body;

    if (!campaignIds || !reason) {
      throw new HttpErrors.BadRequest('campaignIds and reason are required');
    }

    // Verify all campaigns are marked as test
    const campaigns = await this.solanaCampaignRepository.find({
      where: {isTest: true, id: {inq: campaignIds}},
    });

    if (campaigns.length !== campaignIds.length) {
      throw new HttpErrors.Conflict(
        'Some campaigns are not marked as test projects. Aborting deletion.'
      );
    }

    // Get business keys (campaignId) for child tables that reference by business ID
    const campaignBusinessIds = campaigns.map(c => c.campaignId);
    // Get project business IDs (projectId) from campaigns
    const projectBusinessIds = [...new Set(campaigns.map(c => c.projectId))];

    // Get the data source for raw SQL execution
    const ds = this.solanaCampaignRepository.dataSource;

    try {
      // Helper to build $1, $2, ... placeholders
      const placeholders = (arr: any[]) => arr.map((_, i) => `$${i + 1}`).join(',');
      const pidPlaceholders = (arr: any[]) => arr.map((_, i) => `$${i + 1}`).join(',');

      // 1. Check if any of these projects have non-test campaigns remaining BEFORE deleting
      const checkQuery = `
        SELECT COUNT(*) as cnt
        FROM solanacampaign
        WHERE projectid IN (${pidPlaceholders(projectBusinessIds)})
        AND istest = FALSE
      `;
      const checkResult: any = await ds.execute(checkQuery, projectBusinessIds);
      const remainingCount = Number(checkResult[0]?.cnt ?? 0);

      if (remainingCount > 0) {
        throw new HttpErrors.Conflict(
          'Some projects have non-test campaigns. Aborting partial deletion.'
        );
      }

      // 2. Delete solana_tx where referenceType = 'campaign' and referenceId in campaignBusinessIds
      const txDeleteQuery = `
        DELETE FROM solanatx
        WHERE referencetype = 'campaign'
        AND referenceid IN (${placeholders(campaignBusinessIds)})
      `;
      const txResult = await ds.execute(txDeleteQuery, campaignBusinessIds);
      const deletedTx = (txResult as any).count ?? 0;

      // 3. Delete solana_investment records linked to these campaigns (by campaignid business key)
      const invDeleteQuery = `
        DELETE FROM solanainvestment
        WHERE campaignid IN (${placeholders(campaignBusinessIds)})
      `;
      const invResult = await ds.execute(invDeleteQuery, campaignBusinessIds);
      const deletedInvestments = (invResult as any).count ?? 0;

      // 4. Delete solana_collateral records linked to these campaigns (by campaignid business key)
      const colDeleteQuery = `
        DELETE FROM solanacollateral
        WHERE campaignid IN (${placeholders(campaignBusinessIds)})
      `;
      const colResult = await ds.execute(colDeleteQuery, campaignBusinessIds);
      const deletedCollaterals = (colResult as any).count ?? 0;

      // 5. Delete solana_campaign records (by UUID id)
      const campDeleteQuery = `
        DELETE FROM solanacampaign
        WHERE id IN (${placeholders(campaignIds)})
      `;
      const campResult = await ds.execute(campDeleteQuery, campaignIds);
      const deletedCampaigns = (campResult as any).count ?? 0;

      // 6. Delete test solana_project records that are now orphaned (by projectid business key)
      const projDeleteQuery = `
        DELETE FROM solanaproject
        WHERE projectid IN (${pidPlaceholders(projectBusinessIds)})
      `;
      const projResult = await ds.execute(projDeleteQuery, projectBusinessIds);
      const deletedProjects = (projResult as any).count ?? 0;

      const result = {
        deletedCampaigns,
        deletedInvestments,
        deletedCollaterals,
        deletedTx,
        deletedProjects,
        reason,
      };

      return result;
    } catch (error) {
      throw error;
    }
  }
}