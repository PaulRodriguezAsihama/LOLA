import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {
  Filter,
  repository
} from '@loopback/repository';
import {
  get,
  HttpErrors,
  param,
} from '@loopback/rest';
import {SecurityBindings, securityId, UserProfile} from '@loopback/security';
import {ProjectState, UserRole} from '../enums';
import {PublicKey} from '@solana/web3.js';
import {Campaign, User, Visit} from '../models';
import {CampaignRepository, SolanaCampaignRepository, UserRepository, VisitRepository} from '../repositories';
import {SolanaCampaignService} from '../services/solana-campaign.service';
import {SolanaInvestmentService} from '../services/solana-investment.service';
import {Paginated} from '../types/general';
import {isValidUUID} from '../utils/validations';
import {getCampaignInvestorsResponse, getCampaignStatsResponse} from './responses/visit-project-response';
import {CampaignInvestorModel, CampaignStatsModel, VisitModel} from './schemas/visit-project.schema';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER]
})
export class VisitProjectController {
  constructor(
    @repository(VisitRepository)
    public visitRepository: VisitRepository,
    @repository(UserRepository)
    public userRepository: UserRepository,
    @repository(CampaignRepository)
    public campaignRepository: CampaignRepository,
    @repository(SolanaCampaignRepository)
    private solanaCampaignRepository: SolanaCampaignRepository,
    @inject('services.SolanaCampaignService')
    private solanaCampaignService: SolanaCampaignService,
    @inject('services.SolanaInvestmentService')
    private solanaInvestmentService: SolanaInvestmentService,
  ) { }

  @get('/campaigns/stats/{id}', {
    summary: 'Get campaign statistics',
    responses: getCampaignStatsResponse
  })
  async getCampaignStats(
    @param.path.string('id') id: string,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.query.string('startDate', {
      schema: {
        type: 'string',
        format: 'date',
      }
    })
    startDate?: string,
    @param.query.string('endDate', {
      schema: {
        type: 'string',
        format: 'date',
      }
    })
    endDate?: string,
  ): Promise<CampaignStatsModel> {
    const verifiedCampaign = await this.verifyCampaign(currentUserProfile, id);

    startDate = startDate ?? verifiedCampaign.startDate!.toISOString();
    endDate = endDate ?? new Date().toISOString();

    const campaign = await this.campaignRepository.findById(verifiedCampaign.id, {
      include: [{
        relation: 'project',
        scope: {
          include: [{
            relation: 'visits',
            scope: {
              where: {
                visitedAt: {between: [startDate, endDate]}
              }
            }
          }]
        }
      }]
    });

    if (!campaign.contractAddress) {
      throw HttpErrors.Conflict('The project has no contract data');
    }

    try {
      new PublicKey(campaign.contractAddress);
    } catch {
      throw HttpErrors.Conflict('La campaña no es una campaña Solana válida');
    }

    const solanaCampaign = await this.solanaCampaignService.getByCampaignPda(campaign.contractAddress);
    if (!solanaCampaign) {
      throw HttpErrors.NotFound('No se encuentra la campaña Solana');
    }

    const campaignStartDate = new Date(startDate);
    const campaignEndDate = new Date(endDate);
    const investments = await this.solanaInvestmentService.getByCampaignId(solanaCampaign.campaignId);
    const confirmedInvestments = investments.filter(inv => {
      const invDate = new Date(inv.createdAt ?? Date.now());
      return inv.status === 'confirmed' && invDate >= campaignStartDate && invDate <= campaignEndDate;
    });

    const totalAmountRaised = confirmedInvestments.reduce((acc, curr) => acc + curr.amount, 0).toString();
    const uniqueInvestors = new Set(confirmedInvestments.map(inv => inv.investor));
    const investorsCount = uniqueInvestors.size;

    const visitsByDay: VisitModel[] = [];

    for (const visit of campaign.project.visits ?? []) {
      const date = visit.visitedAt.toLocaleDateString();
      const existingVisit = visitsByDay.find(v => v.timestamp === date);
      if (existingVisit) {
        existingVisit.visits++;
      } else {
        visitsByDay.push({timestamp: date, visits: 1});
      }
    }

    return {
      totalVisits: campaign.project.visits?.length ?? 0,
      minFundraisingGoal: (solanaCampaign.minFundingGoal ?? 0).toString(),
      fundraisingGoal: solanaCampaign.fundingGoal.toString(),
      totalAmountRaised,
      targetRaised: parseFloat(totalAmountRaised) * 100 / solanaCampaign.fundingGoal,
      investorsCount,
      visitsByDay,
    }
  }

  @get('/campaigns/investors/{id}', {
    summary: 'Get campaign investor list',
    responses: getCampaignInvestorsResponse
  })
  async getCampaignInvestors(
    @param.path.string('id') id: string,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.filter(Visit, {exclude: ['where', 'include']}) filter: Filter<User>,
  ): Promise<Paginated<CampaignInvestorModel>> {
    const verifiedCampaign = await this.verifyCampaign(currentUserProfile, id);
    filter.skip = filter.skip ?? 0;
    filter.limit = filter.limit ?? 10;

    if (!verifiedCampaign.contractAddress) {
      throw HttpErrors.Conflict('The project has no contract data');
    }

    try {
      new PublicKey(verifiedCampaign.contractAddress);
    } catch {
      throw HttpErrors.Conflict('La campaña no es una campaña Solana válida');
    }

    const solanaCampaign = await this.solanaCampaignService.getByCampaignPda(verifiedCampaign.contractAddress);
    if (!solanaCampaign) {
      throw HttpErrors.NotFound('No se encuentra la campaña Solana');
    }

    const investments = await this.solanaInvestmentService.getByCampaignId(solanaCampaign.campaignId);
    const confirmedInvestments = investments.filter(inv => inv.status === 'confirmed');
    const investorAddresses = confirmedInvestments.map(inv => ({
      address: inv.investor,
      amount: inv.amount.toString(),
      timestamp: inv.createdAt
    }));

    const users = await this.userRepository.findWithResolver({
      include: [{
        relation: 'wallets',
        scope: {
          where: {address: {inq: investorAddresses.map(d => d.address)}}
        }
      }]
    });

    const usersData = investorAddresses.map(invest => {
      const relatedUser = users.find(user => user.wallets?.find(wallet => wallet.address === invest.address));
      return {
        name: relatedUser?.name,
        lastName: relatedUser?.lastName,
        email: relatedUser?.email,
        investDate: invest.timestamp ?? new Date(),
        investAmount: invest.amount
      }
    });

    return {
      data: usersData.slice(filter.skip, filter.skip + filter.limit),
      count: usersData.length,
      pageSize: filter.limit,
    };
  }

  private async verifyCampaign(currentUserProfile: UserProfile, id: string) {
    const userId = currentUserProfile[securityId];

    if (!isValidUUID(id)) {
      throw HttpErrors.BadRequest('Id de campaña inválido');
    }
    const user = await this.userRepository.findById(userId);

    let filter: Filter<Campaign> = {
      where: {id},
      include: [{
        relation: 'project',
        scope: {
          include: [{
            relation: 'company',
            scope: {
              where: {userId}
            }
          }]
        }
      }]
    };
    if (user.role === UserRole.SUPER) {
      filter = {where: {id}, include: ['project']};
    }

    const campaign = (await this.campaignRepository.findWithResolver(filter))[0];


    if (!campaign || !campaign.project) {
      throw HttpErrors.NotFound('No se encuentra la campaña');
    }

    if (campaign.project.state !== ProjectState.ACTIVE) {
      throw HttpErrors.Conflict('El proyecto aún no fué publicado');
    }

    return campaign;
  }
}
