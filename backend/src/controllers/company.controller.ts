import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {Filter, repository} from '@loopback/repository';
import {del, HttpErrors, param, patch, post, Request, requestBody, Response, RestBindings} from '@loopback/rest';
import {SecurityBindings, securityId, UserProfile} from '@loopback/security';
import {ProjectState, UserRole} from '../enums';
import {Company, FileStorage, TeamMember} from '../models';
import {CompanyFileStorageRepository, CompanyRepository, LocationRepository, UserRepository} from '../repositories';
import {LocalStorageService} from '../services/local-storage.service';
import {FileType} from '../types/files';
import {errorMessageResponse, parseFormData} from '../utils/services';
import {isValidUUID, validateWithSchema} from '../utils/validations';
import {PatchCompanyRequest} from './requests/company.request';
import {SingleFileRequest} from './requests/file.request';
import {NewTeamMemberRequest, SelectTeamMemberRequest} from './requests/team-member.request';
import {deleteCompanyFileResponse, newCompanyTeamMemberResponse, patchCompanyFileResponse, patchCompanyResponse, selectCompanyTeamMemberResponse} from './responses/company.response';
import {CompanyModel} from './schemas/company.schema';
import {NewTeamMemberModel, newTeamMemberSchema, SelectTeamMemberModel, selectTeamMemberSchema} from './schemas/team-member.chema';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER]
})
export class CompanyController {

  constructor(
    @repository(CompanyRepository)
    private companyRepository: CompanyRepository,
    @repository(CompanyFileStorageRepository)
    private companyFileStorageRepository: CompanyFileStorageRepository,
    @repository(LocationRepository)
    private locationRepository: LocationRepository,
    @repository(UserRepository)
    private userRepository: UserRepository,
    @inject('services.LocalStorageService')
    private localStorageService: LocalStorageService,
  ) {
  }

  @patch('/companies/{id}', {
    summary: 'Update company basic data (no files)',
    responses: patchCompanyResponse
  })
  async updateCompany(
    @param.path.string('id') id: string,
    @requestBody(PatchCompanyRequest)
    request: CompanyModel,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
  ): Promise<void> {
    const company = await this.verifyCompany(currentUserProfile, id);
    const {location, channels, ...companyData} = request;

    if (Object.keys(companyData).length > 0) {
      await this.companyRepository.updateById(company.id, companyData);
    }

    if (channels && channels.length > 0) {
      await this.companyRepository.channels(company.id).delete();
      for (const channel of channels) {
        await this.companyRepository.channels(company.id).create(channel);
      }
    }

    if (location) {
      const existingLocation = (await this.companyRepository.locations(company.id).find())[0];
      if (existingLocation) {
        await this.locationRepository.updateById(existingLocation.id, {
          lat: location.lat.toString(),
          lng: location.lng.toString(),
          address: location.address
        })
      } else {
        await this.companyRepository.locations(company.id).create({
          lat: location.lat.toString(),
          lng: location.lng.toString(),
          address: location.address
        })
      }
    }
  }

  @post('/companies/{companyId}/new-team-member', {
    summary: 'Create new team member for company',
    responses: newCompanyTeamMemberResponse
  })
  async createTeamMember(
    @param.path.string('companyId') companyId: string,
    @requestBody(NewTeamMemberRequest)
    request: Request,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<TeamMember | void> {
    const company = await this.verifyCompany(currentUserProfile, companyId, false);

    const registeredTeamMembers = await this.companyRepository.teamMembers(company.id).find();
    if (registeredTeamMembers.length >= 3) {
      throw new HttpErrors.BadRequest('Solo se puede agregar un máximo de 3 miembros al equipo');
    }

    await parseFormData(request, resp, [
      {name: 'profileImage', maxCount: 1},
    ]);
    const {teamMemberData} = request.body;

    if (!teamMemberData) {
      throw new HttpErrors.UnprocessableEntity('No se han enviado los datos');
    }
    const parsedTeamMemberData: NewTeamMemberModel = JSON.parse(teamMemberData);

    const validation = validateWithSchema(newTeamMemberSchema, parsedTeamMemberData);
    if (!validation.valid) {
      resp.status(422).send(validation.errors);
      return;
    }

    const userWithSameEmail = await this.userRepository.find({
      where: {email: parsedTeamMemberData.email}
    });

    if (userWithSameEmail.length > 0) {
      throw new HttpErrors.Conflict('Ya hay un usuario con el mismo correo');
    }

    const files = request.files as {
      [field: string]: Express.Multer.File[]
    } | undefined;

    if (!files?.profileImage) {
      throw new HttpErrors.UnprocessableEntity('Se requiere la foto de perfil')
    }

    const transaction = await this.userRepository.dataSource.beginTransaction({
      isolationLevel: 'READ COMMITTED',
    });

    const fileStorages: FileStorage[] = [];
    try {
      const fileStorage = (await this.localStorageService.uploadAndRegisterFile(files.profileImage, 'image', transaction))[0];
      fileStorages.push(fileStorage);

      const user = await this.userRepository.create({
        name: parsedTeamMemberData.name,
        lastName: parsedTeamMemberData.lastName,
        email: parsedTeamMemberData.email,
        profileId: fileStorage.id,
      }, {transaction});

      for (const channel of parsedTeamMemberData.channels) {
        await this.userRepository.channels(user.id).create(channel, {throughOptions: {transaction}});
      }

      const teamMember = await this.companyRepository.teamMembers(company.id).create({
        position: parsedTeamMemberData.position,
        experience: parsedTeamMemberData.experience,
        userId: user.id,
        isCreated: true,
      }, {transaction});

      await transaction.commit();
      return teamMember;
    } catch (error) {
      await transaction.rollback();
      await this.localStorageService.deleteFiles(fileStorages);
      resp.status(500).send(errorMessageResponse(error, 'No fue posible guardar los archivos'));
      return;
    }
  }

  @post('/companies/{companyId}/select-team-member', {
    summary: 'Select a team member from registered users for company',
    responses: selectCompanyTeamMemberResponse
  })
  async selectTeamMember(
    @param.path.string('companyId') companyId: string,
    @requestBody(SelectTeamMemberRequest)
    request: Request,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<TeamMember | void> {
    const company = await this.verifyCompany(currentUserProfile, companyId, false);

    const registeredTeamMembers = await this.companyRepository.teamMembers(company.id).find();
    if (registeredTeamMembers.length >= 3) {
      throw new HttpErrors.BadRequest('Solo se puede agregar un máximo de 3 miembros al equipo');
    }

    await parseFormData(request, resp, [
      {name: 'profileImage', maxCount: 1},
    ]);
    const {teamMemberData} = request.body;

    if (!teamMemberData) {
      throw new HttpErrors.UnprocessableEntity('No se han enviado los datos');
    }
    const parsedTeamMemberData: SelectTeamMemberModel = JSON.parse(teamMemberData);

    const validation = validateWithSchema(selectTeamMemberSchema, parsedTeamMemberData);
    if (!validation.valid) {
      resp.status(422).send(validation.errors);
      return;
    }

    const user = await this.userRepository.findOne({
      where: {id: parsedTeamMemberData.userId}
    });

    if (!user) {
      throw HttpErrors.NotFound('Usuario no encontrado');
    }

    const files = request.files as {
      [field: string]: Express.Multer.File[]
    } | undefined;

    if (!files?.profileImage) {
      throw new HttpErrors.UnprocessableEntity('Se requiere la foto de perfil')
    }

    const fileStorages: FileStorage[] = [];
    try {
      const fileStorage = (await this.localStorageService.uploadAndRegisterFile(files.profileImage, 'image'))[0];
      fileStorages.push(fileStorage);

      await this.userRepository.updateById(user.id, {profileId: fileStorage.id});
      await this.userRepository.channels(user.id).delete();

      for (const channel of parsedTeamMemberData.channels) {
        await this.userRepository.channels(user.id).create(channel);
      }

      const teamMember = await this.companyRepository.teamMembers(company.id).create({
        position: parsedTeamMemberData.position,
        experience: parsedTeamMemberData.experience,
        userId: user.id,
        isCreated: false,
      });

      return teamMember;
    } catch (error) {
      await this.localStorageService.deleteFiles(fileStorages);
      resp.status(500).send(errorMessageResponse(error, 'No fue posible guardar los archivos'));
      return;
    }
  }

  @patch('/companies/{id}/aboutUsImage', {
    summary: 'Update the about us image for company',
    responses: patchCompanyFileResponse
  })
  async updateAboutUsImage(
    @param.path.string('id') id: string,
    @requestBody(SingleFileRequest('aboutUsImage'))
    request: Request,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    await this.updateCompanyFile(currentUserProfile, id, request, resp, 'aboutUsImage', 'image');
  }

  @del('/companies/{id}/aboutUsImage', {
    summary: 'Delete the about us image for company',
    responses: deleteCompanyFileResponse
  })
  async deleteAboutUsImage(
    @param.path.string('id') id: string,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    await this.deleteCompanyFile(currentUserProfile, id, resp, 'aboutUsImage');
  }

  @patch('/companies/{id}/contactsImage', {
    summary: 'Update the contacts image for company',
    responses: patchCompanyFileResponse
  })
  async udpateContactsImage(
    @param.path.string('id') id: string,
    @requestBody(SingleFileRequest('contactsImage'))
    request: Request,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    await this.updateCompanyFile(currentUserProfile, id, request, resp, 'contactsImage', 'image');
  }

  @del('/companies/{id}/contactsImage', {
    summary: 'Delete the contacts image for company',
    responses: deleteCompanyFileResponse
  })
  async deleteContactsImage(
    @param.path.string('id') id: string,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    await this.deleteCompanyFile(currentUserProfile, id, resp, 'contactsImage');
  }

  private async updateCompanyFile(currentUserProfile: UserProfile, id: string, request: Request, resp: Response, tag: string, fileType: FileType) {
    const company = await this.verifyCompany(currentUserProfile, id);

    await parseFormData(request, resp, [
      {name: tag, maxCount: 1},
    ]);

    const files = request.files as {
      [field: string]: Express.Multer.File[]
    } | undefined

    if (!files?.[tag]) {
      throw HttpErrors.UnprocessableEntity('El archivo es obligatorio');
    }

    const transaction = await this.companyFileStorageRepository.dataSource.beginTransaction({
      isolationLevel: 'READ COMMITTED'
    });

    const fileStorages: FileStorage[] = [];

    try {
      const previousFiles = await this.companyFileStorageRepository.find({
        where: {companyId: company.id, tag},
        include: ['fileStorage']
      });

      const fileStorage = await this.localStorageService.uploadAndRegisterFile(files[tag], fileType);
      fileStorages.push(...fileStorage);

      await this.companyFileStorageRepository.createAll(
        fileStorage.map(f => ({
          fileStorageId: f.id,
          companyId: company.id,
          tag
        })), {transaction});

      await transaction.commit();

      if (previousFiles.length > 0) {
        await this.companyFileStorageRepository.deleteAll({
          id: {inq: previousFiles.map(f => f.id)}
        });

        await this.localStorageService.deleteFiles(
          previousFiles.map(file => file.fileStorage)
        );
      }
    } catch (error) {
      await transaction.rollback();
      await this.localStorageService.deleteFiles(fileStorages);
      resp.status(500).send('No fue posible guardar los archivos');
    }
  }

  private async deleteCompanyFile(currentUserProfile: UserProfile, companyId: string, resp: Response, tag: string) {
    const company = await this.verifyCompany(currentUserProfile, companyId);
    const companyFiles = await this.companyFileStorageRepository.find({
      where: {companyId: company.id, tag},
      include: ['fileStorage']
    });

    if (companyFiles.length > 0) {
      try {
        await this.companyFileStorageRepository.deleteAll({
          id: {inq: companyFiles.map(f => f.id)}
        });
        await this.localStorageService.deleteFiles(companyFiles.map(f => f.fileStorage));
      } catch (error) {
        resp.status(500).send('No fue posible elimiar los archivos');
      }
    } else {
      throw HttpErrors.NotFound("No se encontró el archivo")
    }
  }

  private async verifyCompany(currentUserProfile: UserProfile, id: string, verifyState = true) {
    const userId = currentUserProfile[securityId];

    if (!isValidUUID(id)) {
      throw HttpErrors.BadRequest('Id de empresa inválido');
    }

    let filter: Filter<Company> = {
      where: {id, userId},
      include: [{
        relation: 'projects',
        scope: {
          order: ['createdAt DESC'],
        }
      }]
    }

    const user = await this.userRepository.findById(userId);
    if (user.role === UserRole.SUPER) {
      filter = {
        where: {id},
        include: [{
          relation: 'projects',
          scope: {
            order: ['createdAt DESC'],
          }
        }]
      }
    }

    const company = (await this.companyRepository.findWithResolver(filter))[0];

    if (!company || !company.projects) {
      throw HttpErrors.NotFound('No se encuentra la empresa');
    }
    if (verifyState && company.projects[0].state !== ProjectState.DRAFT && company.projects[0].state !== ProjectState.IN_POST_REQUEST) {
      throw HttpErrors.Conflict('El proyecto ya fué publicado, no se puede modificar ni eliminar');
    }

    return company;
  }
}
