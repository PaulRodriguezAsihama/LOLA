import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {repository} from '@loopback/repository';
import {del, HttpErrors, param, Response, RestBindings} from '@loopback/rest';
import {SecurityBindings, securityId, UserProfile} from '@loopback/security';
import {UserRole} from '../enums';
import {AuditRepository} from '../repositories';
import {LocalStorageService} from '../services/local-storage.service';
import {isValidUUID} from '../utils/validations';
import {deleteAuditResponse} from './responses/audit.response';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER]
})
export class AuditController {
  constructor(
    @repository(AuditRepository)
    private auditRepository: AuditRepository,
    @inject('services.LocalStorageService')
    private localStorageService: LocalStorageService,
  ) { }

  @del('/audits/{id}', {
    responses: deleteAuditResponse
  })
  async delete(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.path.string('id') id: string,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    const audit = await this.verifyAudit(currentUserProfile, id);

    try {
      await this.auditRepository.deleteById(audit.id);
      await this.localStorageService.deleteFiles([audit.image]);
    } catch (error) {
      resp.status(500).send('No fue posible elimiar los archivos');
    }
  }

  private async verifyAudit(currentUserProfile: UserProfile, id: string) {
    const userId = currentUserProfile[securityId];

    if (!isValidUUID(id)) {
      throw HttpErrors.BadRequest('Id de audit inválido');
    }

    const audit = (await this.auditRepository.findWithResolver({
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
      }, {
        relation: 'image'
      }]
    }))[0];

    if (!audit) {
      throw HttpErrors.NotFound('No se encuentra el audit');
    }

    return audit;
  }
}
