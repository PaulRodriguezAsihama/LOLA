import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {repository} from '@loopback/repository';
import {del, HttpErrors, param} from '@loopback/rest';
import {SecurityBindings, securityId, UserProfile} from '@loopback/security';
import {ProjectState, UserRole} from '../enums';
import {PaymentRepository} from '../repositories';
import {isValidUUID} from '../utils/validations';
import {deletePaymentResponse} from './responses/payment.response';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER]
})
export class PaymentController {
  constructor(
    @repository(PaymentRepository)
    private paymentRepository: PaymentRepository,
  ) { }

  @del('/payments/{id}', {
    responses: deletePaymentResponse
  })
  async delete(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.path.string('id') id: string
  ): Promise<void> {
    await this.verifyPayment(currentUserProfile, id);
    return this.paymentRepository.deleteById(id);
  }

  private async verifyPayment(currentUserProfile: UserProfile, id: string) {
    const userId = currentUserProfile[securityId];

    if (!isValidUUID(id)) {
      throw HttpErrors.BadRequest('Id de pago inválido');
    }

    const payment = (await this.paymentRepository.findWithResolver({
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

    if (!payment || !payment.campaign.project) {
      throw HttpErrors.NotFound('Pago no encontrado');
    }

    if (payment.campaign.project.state !== ProjectState.DRAFT && payment.campaign.project.state !== ProjectState.IN_POST_REQUEST) {
      throw HttpErrors.Conflict('El proyecto ya fué publicado, no se puede modificar ni eliminar');
    }

    return payment;
  }
}
