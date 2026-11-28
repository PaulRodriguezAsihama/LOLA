import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {Filter, repository} from '@loopback/repository';
import {HttpErrors, param, patch, post, requestBody, Response, RestBindings} from '@loopback/rest';
import {SecurityBindings, securityId, UserProfile} from '@loopback/security';
import {PublicKey} from '@solana/web3.js';
import _ from 'lodash';
import {CampaignState, ProjectState, UserRole} from '../enums';
import {Campaign, Milestone, Payment} from '../models';
import {CampaignRepository, NewRepository, SolanaCampaignRepository, UserRepository} from '../repositories';
import {SolanaCampaignService} from '../services/solana-campaign.service';
import {PROD_MODE} from '../utils/others';
import {isValidUUID, validateDateRange} from '../utils/validations';
import {PatchCampaignRequest} from './requests/campaign.request';
import {MilestoneRequest} from './requests/milestone.request';
import {PaymentRequest, PeriodicPaymentRequest} from './requests/payment.request';
import {cancelCampaignResponse, newCampaignMilestoneResponse, newCampaignPaymentResponse, updateCampaignPeriodicPaymentResponse, updateCampaignResponse} from './responses/campaign.response';
import {CampaignModel} from './schemas/campaign.schema';
import {MilestoneModel} from './schemas/milestone.schema';
import {PaymentModel, PeriodicPaymentModel} from './schemas/payment.schema';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER]
})
export class CampaignController {
  constructor(
    @repository(CampaignRepository)
    private campaignRepository: CampaignRepository,
    @repository(NewRepository)
    private newRepository: NewRepository,
    @repository(UserRepository)
    private userRepository: UserRepository,
    @repository(SolanaCampaignRepository)
    private solanaCampaignRepository: SolanaCampaignRepository,
    @inject('services.SolanaCampaignService')
    private solanaCampaignService: SolanaCampaignService,
  ) { }

  @patch('/campaigns/{id}', {
    summary: 'Update the base data of a campaign',
    responses: updateCampaignResponse
  })
  async update(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.path.string('id') id: string,
    @requestBody(PatchCampaignRequest)
    request: CampaignModel,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    const campaign = await this.verifyCampaign(currentUserProfile, id, false);
    if (request.endDate) {
      const modifiedDate = new Date(request.endDate);
      modifiedDate.setUTCHours(23, 59, 59);
      request.endDate = modifiedDate.toISOString();
    }

    if (campaign.project.state === ProjectState.DRAFT || campaign.project.state === ProjectState.IN_POST_REQUEST) {
      return this.campaignRepository.updateById(campaign.id, request);
    }

    if (!request.notifyNewId) {
      throw HttpErrors.Conflict('No se puede modificar las fechas de una campaña publicada sin una noticia');
    }
    if (!await this.newRepository.exists(request.notifyNewId)) {
      throw HttpErrors.NotFound('No se encuentra la noticia');
    }
    if (!campaign.contractAddress) {
      throw HttpErrors.Conflict('Campaign without contract address');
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

    const campaignState = solanaCampaign.state;
    try {
      if (campaignState === 'draft' || campaignState === 'collateral_pending') {
        const dates = _.pick(request, 'startDate', 'endDate');
        const validation = validateDateRange(dates.startDate, dates.endDate);
        if (validation !== true) {
          throw HttpErrors.Conflict(validation);
        }

        await this.campaignRepository.updateById(id, dates);

      } else if (campaignState === 'active') {
        if (!request.endDate || new Date(request.endDate).getTime() < new Date().getTime()) {
          throw HttpErrors.Conflict('En una campaña activa, la fecha de fin es obligatoria y posterior a la fecha actual');
        }
        await this.campaignRepository.updateById(id, {
          endDate: request.endDate
        });
      } else {
        throw HttpErrors.Conflict('La campaña terminó, no se puede modificar');
      }
    } catch (error) {
      if (error instanceof HttpErrors.Conflict) {
        throw error;
      }

      const message = {
        message: 'No fue posible actualizar la campaña',
        details: error.message ?? error
      };

      if (PROD_MODE) {
        message.details = '';
      }
      resp.status(500).send(message);
      return;
    }
  }

  @post('/campaigns/{id}/milestone', {
    summary: 'Create new milestone for campaign',
    responses: newCampaignMilestoneResponse
  })
  async createMilestone(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.path.string('id') id: string,
    @requestBody(MilestoneRequest(true))
    request: MilestoneModel
  ): Promise<Milestone> {
    const campaign = await this.verifyCampaign(currentUserProfile, id);
    return this.campaignRepository.milestones(campaign.id).create(request);
  }

  @post('/campaigns/{id}/payment', {
    summary: 'Create new payment for campaign',
    responses: newCampaignPaymentResponse
  })
  async createPayment(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.path.string('id') id: string,
    @requestBody(PaymentRequest)
    request: PaymentModel
  ): Promise<Payment> {
    const campaign = await this.verifyCampaign(currentUserProfile, id);
    return this.campaignRepository.payments(campaign.id).create(request);
  }

  @patch('/campaigns/{id}/periodic-payment', {
    summary: 'Update the periodic payment of permanent project',
    responses: updateCampaignPeriodicPaymentResponse
  })
  async updatePeriodicPayment(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.path.string('id') id: string,
    @requestBody(PeriodicPaymentRequest)
    request: PeriodicPaymentModel
  ): Promise<void> {
    const campaign = await this.verifyCampaign(currentUserProfile, id)

    const payment = (await this.campaignRepository.periodicPayments(campaign.id).find())[0];
    if (!payment) {
      await this.campaignRepository.periodicPayments(campaign.id).create(request);
    } else {
      await this.campaignRepository.periodicPayments(campaign.id).patch(request, {id: payment.id});
    }
  }

  @patch('/campaigns/cancel/{id}', {
    summary: 'Cancel a no-ended campaign',
    responses: cancelCampaignResponse
  })
  async cancelCampaign(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.path.string('id') id: string,
    @param.query.string('newId', {required: true, schema: {type: 'string', format: 'uuid'}}) newId: string,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    const campaign = await this.verifyCampaign(currentUserProfile, id, false);
    if (!await this.newRepository.exists(newId)) {
      throw HttpErrors.NotFound('No se encuentra la noticia');
    }

    if (campaign.project.state === ProjectState.DRAFT || campaign.project.state === ProjectState.IN_POST_REQUEST) {
      throw HttpErrors.Conflict('La campaña aún no fué publicada, no se puede cancelar');
    }

    if (!campaign.contractAddress) {
      throw HttpErrors.Conflict('Campaign without contract address');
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

    try {
      await this.solanaCampaignService.updateState(solanaCampaign.campaignId, 'cancelled');
      await this.campaignRepository.updateById(campaign.id, {state: CampaignState.CANCELED})
    } catch (error) {
      const message = {
        message: 'No fue posible cancelar la campaña',
        details: error.message ?? error
      };

      if (PROD_MODE) {
        message.details = '';
      }
      resp.status(500).send(message);
      return;
    }
  }

  private async verifyCampaign(currentUserProfile: UserProfile, id: string, verifyState = true) {
    const userId = currentUserProfile[securityId];

    if (!isValidUUID(id)) {
      throw HttpErrors.BadRequest('Id de campaña inválido');
    }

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
    }

    const user = await this.userRepository.findById(userId);
    if (user.role === UserRole.SUPER) {
      filter = {
        where: {id},
        include: [{
          relation: 'project',
          scope: {
            include: [{
              relation: 'company'
            }]
          }
        }]
      }
    }

    const campaign = (await this.campaignRepository.findWithResolver(filter))[0];

    if (!campaign || !campaign.project) {
      throw HttpErrors.NotFound('No se encuentra la campaña');
    }

    if (verifyState && campaign.project.state !== ProjectState.DRAFT && campaign.project.state !== ProjectState.IN_POST_REQUEST) {
      throw HttpErrors.Conflict('El proyecto ya fué publicado, no se puede modificar ni eliminar');
    }

    return campaign;
  }
}
