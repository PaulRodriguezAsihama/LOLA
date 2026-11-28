import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {repository} from '@loopback/repository';
import {HttpErrors, param, patch, requestBody} from '@loopback/rest';
import {SecurityBindings, securityId, UserProfile} from '@loopback/security';
import {ProjectState, UserRole} from '../enums';
import {TokenRepository} from '../repositories';
import {isValidUUID} from '../utils/validations';
import {PatchTokenRequest} from './requests/token.request';
import {patchTokenResponse} from './responses/token.response';
import {PatchTokenModel} from './schemas/token.schema';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER]
})
export class TokenController {
  constructor(
    @repository(TokenRepository)
    private tokenRepository: TokenRepository,
  ) { }

  @patch('/tokens/{id}', {
    summary: 'Update token data',
    responses: patchTokenResponse
  })
  async update(
    @param.path.string('id') id: string,
    @requestBody(PatchTokenRequest)
    request: PatchTokenModel,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
  ): Promise<void> {
    const token = await this.verifyToken(currentUserProfile, id);
    await this.tokenRepository.updateById(token.id, request);
  }

  private async verifyToken(currentUserProfile: UserProfile, id: string, verifyState = true) {
    const userId = currentUserProfile[securityId];

    if (!isValidUUID(id)) {
      throw HttpErrors.BadRequest('Id de token inválido');
    }

    const token = (await this.tokenRepository.findWithResolver({
      where: {id},
      include: [{
        relation: 'project',
        scope: {
          order: ['createdAt DESC'],
          include: [{
            relation: 'company',
            scope: {
              where: {userId}
            }
          }]
        }
      }]
    }))[0];

    if (!token || !token.project) {
      throw HttpErrors.NotFound('Token no encontrado');
    }

    if (verifyState && token.project.state !== ProjectState.DRAFT && token.project.state !== ProjectState.IN_POST_REQUEST) {
      throw HttpErrors.Conflict('El proyecto ya fué publicado, no se puede modificar ni eliminar');
    }

    return token;
  }
}
