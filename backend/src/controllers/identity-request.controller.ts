import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {
  repository
} from '@loopback/repository';
import {
  getModelSchemaRef,
  HttpErrors,
  param,
  patch,
  requestBody
} from '@loopback/rest';
import {UserRole} from '../enums';
import {IdentityRequest} from '../models';
import {IdentityRequestRepository} from '../repositories';
import {isValidUUID} from '../utils/validations';
import {patchIdentityRequestResponses} from './responses/identity-request.response';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.SUPER],
})
export class IdentityRequestController {
  constructor(
    @repository(IdentityRequestRepository)
    public identityRequestRepository: IdentityRequestRepository,
  ) { }

  @patch('/identity-requests/{id}', {
    responses: patchIdentityRequestResponses
  })
  async updateById(
    @param.path.string('id') id: string,
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(IdentityRequest, {partial: true, exclude: ['id', 'userId', 'createdAt', 'updatedAt']}),
        },
      },
    })
    identityRequest: IdentityRequest,
  ): Promise<void> {
    if (!isValidUUID(id)) {
      throw new HttpErrors.BadRequest('Invalid id');
    }
    await this.identityRequestRepository.updateById(id, identityRequest);
  }
}
