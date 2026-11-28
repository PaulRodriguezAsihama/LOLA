import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {repository} from '@loopback/repository';
import {del, HttpErrors, param, patch, requestBody} from '@loopback/rest';
import {SecurityBindings, securityId, UserProfile} from '@loopback/security';
import {UserRole} from '../enums';
import {MilestoneRepository} from '../repositories';
import {isValidUUID} from '../utils/validations';
import {MilestoneRequest} from './requests/milestone.request';
import {deleteMilestoneResponse, updateMilestoneResponse} from './responses/milestone.response';
import {MilestoneModel} from './schemas/milestone.schema';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER]
})
export class MilestoneController {
  constructor(
    @repository(MilestoneRepository)
    private milestoneRepository: MilestoneRepository
  ) { }

  @patch('/milestones/{id}', {
    responses: updateMilestoneResponse
  })
  async update(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.path.string('id') id: string,
    @requestBody(MilestoneRequest(false))
    request: Partial<MilestoneModel>
  ): Promise<void> {
    await this.verifyMilestone(currentUserProfile, id);
    return this.milestoneRepository.updateById(id, request);
  }

  @del('/milestones/{id}', {
    responses: deleteMilestoneResponse
  })
  async delete(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.path.string('id') id: string
  ): Promise<void> {
    await this.verifyMilestone(currentUserProfile, id);
    return this.milestoneRepository.deleteById(id);
  }

  private async verifyMilestone(currentUserProfile: UserProfile, id: string) {
    const userId = currentUserProfile[securityId];

    if (!isValidUUID(id)) {
      throw HttpErrors.BadRequest('Id de meta inválido');
    }

    const milestone = (await this.milestoneRepository.findWithResolver({
      where: {id},
      include: [{
        relation: 'campaign',
        scope: {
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
      }]
    }))[0];

    if (!milestone) {
      throw HttpErrors.NotFound('No se encuentra la meta');
    }

    return milestone;
  }
}
