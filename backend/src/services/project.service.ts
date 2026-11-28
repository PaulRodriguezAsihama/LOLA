import {inject, BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {AuditWithRelations, CompanyFileStorageWithRelations, FileStorage, Project, ProjectFileStorageWithRelations, TeamMemberWithRelations} from '../models';
import {ProjectRepository} from '../repositories';
import {SolanaProjectService} from './solana-project.service';
import {SolanaCampaignService} from './solana-campaign.service';
import {PublicKey} from '@solana/web3.js';

@injectable({scope: BindingScope.TRANSIENT})
export class ProjectService {
  constructor(
    @repository(ProjectRepository)
    private projectRepository: ProjectRepository,
    @inject('services.SolanaProjectService')
    private solanaProjectService: SolanaProjectService,
    @inject('services.SolanaCampaignService')
    private solanaCampaignService: SolanaCampaignService,
  ) { }

  async findAllProjectFiles(projectId: string) {
    const project = await this.projectRepository.findById(projectId, {
      include: [
        {
          relation: 'company',
          scope: {
            include: [{
              relation: 'companyFileStorages',
              scope: {
                include: [{
                  relation: 'fileStorage',
                }]
              }
            }, {
              relation: 'teamMembers',
              scope: {
                where: {isCreated: true},
                include: [{
                  relation: 'user',
                  scope: {
                    include: [{
                      relation: 'profile'
                    }]
                  }
                }]
              }
            }]
          }
        },
        {
          relation: 'audits',
          scope: {
            include: ['image']
          }
        },
        {
          relation: 'projectFileStorages',
          scope: {
            include: [{relation: 'fileStorage'}]
          }
        }
      ]
    });

    const fileStoragesToDelete: FileStorage[] = [];

    if (project.projectFileStorages) {
      fileStoragesToDelete.push(...project.projectFileStorages.map((p: ProjectFileStorageWithRelations) => p.fileStorage))
    }

    if (project.company.companyFileStorages) {
      fileStoragesToDelete.push(...project.company.companyFileStorages.map((c: CompanyFileStorageWithRelations) => c.fileStorage))
    }

    if (project.company.teamMembers) {
      project.company.teamMembers.forEach((member: TeamMemberWithRelations) => {
        if (member.user.profile) {
          fileStoragesToDelete.push(member.user.profile)
        }
      })
    }

    if (project.audits) {
      project.audits.forEach((audit: AuditWithRelations) => {
        if (audit.image) {
          fileStoragesToDelete.push(audit.image);
        }
      })
    }

    return fileStoragesToDelete;
  }

  async replaceDataByContract(project: Project) {
    if (!project.contractAddress) {
      project.isCorrect = true;
      return;
    }

    try {
      new PublicKey(project.contractAddress);
    } catch {
      project.isCorrect = true;
      return;
    }

    const solanaProject = await this.solanaProjectService.getByProjectPda(project.contractAddress);
    if (!solanaProject) {
      project.isCorrect = true;
      return;
    }

    if (project.tokens) {
      for (let i = 0; i < project.tokens.length; i++) {
        project.tokens[i] = Object.assign({}, project.tokens[i], {
          ticker: solanaProject.symbol,
          supply: solanaProject.supply,
          decimalAmount: solanaProject.decimals,
        });
      }
    }

    const projectCampaigns = [];
    const tokenSupply = solanaProject.supply?.toString() ?? '';

    if (project.campaigns) {
      for (const campaign of project.campaigns) {
        if (campaign.contractAddress) {
          try {
            new PublicKey(campaign.contractAddress);
          } catch {
            projectCampaigns.push(campaign);
            continue;
          }

          const solanaCampaign = await this.solanaCampaignService.getByCampaignPda(campaign.contractAddress);
          if (solanaCampaign) {
            const campaignData = {
              state: solanaCampaign.state,
              fundraisingGoal: solanaCampaign.fundingGoal,
              minFundraisingGoal: solanaCampaign.minFundingGoal,
              startDate: solanaCampaign.startDate,
              endDate: solanaCampaign.endDate,
            };
            projectCampaigns.push(Object.assign({}, campaign, {...campaignData, tokenSupply}));
          } else {
            projectCampaigns.push(campaign);
          }
        } else {
          projectCampaigns.push(campaign);
        }
      }
    }

    project.isCorrect = true;
    project.campaigns = projectCampaigns;
  }
}
