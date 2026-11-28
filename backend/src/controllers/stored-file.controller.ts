import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {repository} from '@loopback/repository';
import {get, HttpErrors, param, Response, RestBindings} from '@loopback/rest';
import {securityId, SecurityBindings, UserProfile} from '@loopback/security';
import {UserRole} from '../enums';
import {FileStorageRepository, UserRepository} from '../repositories';
import {LocalStorageService} from '../services/local-storage.service';

export class StoredFileController {
  constructor(
    @inject('services.LocalStorageService') private storage: LocalStorageService,
    @repository(FileStorageRepository) private files: FileStorageRepository,
    @repository(UserRepository) private users: UserRepository,
    @inject(RestBindings.Http.RESPONSE) private response: Response,
  ) {}

  @get('/files/{key}')
  async publicFile(@param.path.string('key') key: string): Promise<Response> {
    const {body, mimeType} = await this.storage.read(key, 'public');
    return this.response.set('X-Content-Type-Options', 'nosniff').type(mimeType).send(body);
  }

  @authenticate('jwt')
  @authorize({allowedRoles: [UserRole.ADM, UserRole.SUPER, UserRole.USER]})
  @get('/identity-assets/{key}')
  async identityFile(
    @param.path.string('key') key: string,
    @inject(SecurityBindings.USER) profile: UserProfile,
  ): Promise<Response> {
    if (profile.role === UserRole.USER) {
      const user = await this.users.findById(profile[securityId]);
      const ownProfileImage = user.profileId && await this.files.findOne({
        where: {id: user.profileId, key, bucket: 'identity'},
      });
      if (!ownProfileImage) throw new HttpErrors.NotFound('File not found');
    }
    const {body, mimeType} = await this.storage.read(key, 'identity');
    return this.response.set('Cache-Control', 'private, no-store')
      .set('X-Content-Type-Options', 'nosniff').type(mimeType).send(body);
  }
}
