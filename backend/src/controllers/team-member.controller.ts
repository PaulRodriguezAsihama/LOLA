import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {repository} from '@loopback/repository';
import {del, HttpErrors, param, patch, put, Request, requestBody, Response, RestBindings} from '@loopback/rest';
import {SecurityBindings, securityId, UserProfile} from '@loopback/security';
import {UserRole} from '../enums';
import {FileStorage} from '../models';
import {FileStorageRepository, TeamMemberRepository, UserRepository} from '../repositories';
import {LocalStorageService} from '../services/local-storage.service';
import {parseFormData} from '../utils/services';
import {isValidUUID} from '../utils/validations';
import {SingleFileRequest} from './requests/file.request';
import {UpdateSelectedTeamMemberRequest, UpdateTeamMemberRequest} from './requests/team-member.request';
import {deleteTeamMemberResponse, updateSelectedTeamMemberResponse, updateTeamMemberProfileResponse, updateTeamMemberResponse} from './responses/team-member.response';
import {NewTeamMemberModel, SelectTeamMemberModel} from './schemas/team-member.chema';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER]
})
export class TeamMemberController {

  constructor(
    @repository(TeamMemberRepository)
    private teamMemberRepository: TeamMemberRepository,
    @repository(UserRepository)
    private userRepository: UserRepository,
    @repository(FileStorageRepository)
    private fileStorageRepository: FileStorageRepository,
    @inject('services.LocalStorageService')
    private localStorageService: LocalStorageService,
  ) {
  }

  @put('/team-members/{id}', {
    summary: 'Update created team memeber text data',
    responses: updateTeamMemberResponse
  })
  async update(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.path.string('id') id: string,
    @requestBody(UpdateTeamMemberRequest)
    request: NewTeamMemberModel
  ): Promise<void> {
    const teamMember = await this.verifyTeamMember(currentUserProfile, id);

    if (!teamMember.isCreated) {
      throw new HttpErrors.BadRequest('Este miembro fué elegido, no se puede modificar');
    }

    await this.userRepository.updateById(teamMember.userId, {
      name: request.name,
      lastName: request.lastName,
      email: request.email
    });

    await this.teamMemberRepository.updateById(teamMember.id, {
      experience: request.experience,
      position: request.position
    });

    await this.userRepository.channels(teamMember.userId).delete();

    for (const channel of request.channels) {
      await this.userRepository.channels(teamMember.userId).create(channel);
    }
  }

  @put('/team-members/selected/{id}', {
    summary: 'Update selected team memeber text data',
    responses: updateSelectedTeamMemberResponse
  })
  async updateSelected(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.path.string('id') id: string,
    @requestBody(UpdateSelectedTeamMemberRequest)
    request: SelectTeamMemberModel
  ): Promise<void> {
    const teamMember = await this.verifyTeamMember(currentUserProfile, id);

    if (teamMember.isCreated) {
      throw new HttpErrors.BadRequest('Este miembro fué creado, no se puede modificar desde aquí');
    }

    await this.teamMemberRepository.updateById(teamMember.id, {
      experience: request.experience,
      position: request.position
    });

    await this.userRepository.channels(teamMember.userId).delete();

    for (const channel of request.channels) {
      await this.userRepository.channels(teamMember.userId).create(channel);
    }
  }

  @patch('/team-members/{id}/profile', {
    summary: 'Update team member profile',
    responses: updateTeamMemberProfileResponse
  })
  async updateProfileImage(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.path.string('id') id: string,
    @requestBody(SingleFileRequest('profileImage'))
    request: Request,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ) {
    const teamMember = await this.verifyTeamMember(currentUserProfile, id);

    await parseFormData(request, resp, [
      {name: 'profileImage', maxCount: 1},
    ]);

    const files = request.files as {
      [field: string]: Express.Multer.File[]
    } | undefined

    if (!files?.profileImage) {
      throw HttpErrors.UnprocessableEntity('El archivo es obligatorio');
    }

    const fileStorages: FileStorage[] = [];
    try {

      if (teamMember.user.profileId) {
        const profile = await this.fileStorageRepository.findById(teamMember.user.profileId);
        await this.userRepository.updateById(teamMember.userId, {profileId: undefined});
        await this.localStorageService.deleteFiles([profile]);
      }
      const fileStorage = await this.localStorageService.uploadAndRegisterFile(files.profileImage, 'image');
      fileStorages.push(...fileStorage);

      await this.userRepository.updateById(teamMember.userId, {profileId: fileStorages[0].id});
    } catch (error) {
      await this.localStorageService.deleteFiles(fileStorages);
      resp.status(500).send('No fue posible guardar los archivos');
    }
  }

  @del('/team-members/{id}', {
    responses: deleteTeamMemberResponse
  })
  async delete(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.path.string('id') id: string,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ) {
    const teamMember = await this.verifyTeamMember(currentUserProfile, id);
    await this.teamMemberRepository.deleteById(teamMember.id);
    const user = await this.userRepository.findById(teamMember.userId, {include: ['userCredentials']});
    await this.userRepository.channels(user.id).delete();
    if (user.userCredentials) return;

    try {
      await this.userRepository.deleteById(teamMember.userId);

      if (teamMember.user.profileId) {
        const profile = await this.fileStorageRepository.findById(teamMember.user.profileId);
        await this.localStorageService.deleteFiles([profile])
      }
    } catch (error) {
      resp.status(500).send('No fue posible elimiar los archivos');
    }
  }

  private async verifyTeamMember(currentUserProfile: UserProfile, id: string) {
    const userId = currentUserProfile[securityId];

    if (!isValidUUID(id)) {
      throw HttpErrors.BadRequest('Id de team-member inválido');
    }

    const teamMember = (await this.teamMemberRepository.findWithResolver({
      where: {id},
      include: [{
        relation: 'company',
        scope: {
          where: {userId}
        }
      }, {
        relation: 'user'
      }]
    }))[0];

    if (!teamMember) {
      throw HttpErrors.NotFound('No se encuentra el team-member');
    }

    return teamMember;
  }
}
