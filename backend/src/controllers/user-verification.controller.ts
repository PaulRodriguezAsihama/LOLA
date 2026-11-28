import {authenticate} from '@loopback/authentication';
import {UserServiceBindings} from '@loopback/authentication-jwt';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {EntityNotFoundError, repository} from '@loopback/repository';
import {HttpErrors, param, patch, post, Request, requestBody, Response, RestBindings} from '@loopback/rest';
import {SecurityBindings, securityId, UserProfile} from '@loopback/security';
import {UserRole, VerificationFileType, VerificationState} from '../enums';
import {FileStorage, IdentityFile, User} from '../models';
import {CountryRepository, IdentityFileRepository, IdentityRequestRepository, UserRepository} from '../repositories';
import {CustomUserService, EmailService} from '../services';
import {LocalStorageService} from '../services/local-storage.service';
import {parseFormData} from '../utils/services';
import {isValidUUID, validateWithSchema} from '../utils/validations';
import {RequestVerificationRequest, userUpdateRoleRequest, validateUserRequest} from './requests/user-verifications.request';
import {userUpdateRoleResponse, userVerificationRequestResponse, userVerificationResponse} from './responses/user-verification.response';
import {requestVerificationJsonSchema, RequestVerificationModel, UserUpdateRoleModel, VerifyUserModel} from './schemas/user-verification.schema';

@authenticate('jwt')
export class UserVerificationController {

  constructor(
    @repository(UserRepository)
    private userRepository: UserRepository,
    @inject(UserServiceBindings.USER_SERVICE)
    private userService: CustomUserService,
    @repository(IdentityRequestRepository)
    private identityRequestRepository: IdentityRequestRepository,
    @repository(IdentityFileRepository)
    private identityFileRepository: IdentityFileRepository,
    @repository(CountryRepository)
    private countryRepository: CountryRepository,
    @inject('services.LocalStorageService')
    private localStorageService: LocalStorageService,
    @inject('services.EmailService')
    private emailService: EmailService
  ) {
  }

  @authorize({
    allowedRoles: [UserRole.USER]
  })
  @post('/users/request-verification', {
    summary: 'Request user verification',
    responses: userVerificationRequestResponse
  })
  async requestVerification(
    @requestBody(RequestVerificationRequest)
    request: Request,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,

  ): Promise<User | void> {
    const userId = currentUserProfile[securityId];
    await parseFormData(request, resp, [
      {name: 'backDocument', maxCount: 1},
      {name: 'frontDocument', maxCount: 1},
      {name: 'selfie', maxCount: 1},
    ]);
    const {userData} = request.body;
    if (!userData) {
      throw new HttpErrors.UnprocessableEntity('No se han enviado los datos de usuario');
    }
    const parsedUserData: RequestVerificationModel = JSON.parse(userData);

    const validation = validateWithSchema(requestVerificationJsonSchema, parsedUserData);
    if (!validation.valid) {
      resp.status(422).send(validation.errors);
      return;
    }

    const files = request.files as {
      [field: string]: Express.Multer.File[]
    } | undefined

    if (!files?.backDocument || !files.frontDocument || !files.selfie) {
      throw HttpErrors.UnprocessableEntity('Se requieren los tres archivos');
    }

    try {
      const country = await this.countryRepository.findById(parsedUserData.countryId);

      if (country.regions.length > 0 && (!parsedUserData.region || !country.regions.includes(parsedUserData.region))) {
        throw HttpErrors.UnprocessableEntity('Región no válida para este país');
      }
    } catch (error) {
      if (error instanceof EntityNotFoundError) {
        throw HttpErrors.UnprocessableEntity('Id de país no encontrado');
      } else {
        throw error;
      }
    }

    const transaction = await this.userRepository.dataSource.beginTransaction({
      isolationLevel: 'READ COMMITTED'
    });

    const fileStorages: FileStorage[] = [];
    try {
      const savedIdentityRequest = await this.userRepository.identityRequests(userId).create({
        documentType: parsedUserData.documentType,
        documentNumber: parsedUserData.documentNumber,
      }, {transaction});

      const identityFiles: Partial<IdentityFile>[] = [];

      let profileId: string | undefined = undefined;
      for (const key of Object.keys(files)) {
        const fileStorage = await this.localStorageService.uploadAndRegisterFile(files[key], 'image', undefined, 'identity');
        fileStorages.push(...fileStorage);
        identityFiles.push({
          fileStorageId: fileStorage[0].id,
          identityRequestId: savedIdentityRequest.id,
          tag: key as VerificationFileType
        });
        if (key === VerificationFileType.SELFIE) {
          profileId = fileStorage[0].id
        }
      }

      await this.userRepository.updateById(userId, {
        name: parsedUserData.name,
        lastName: parsedUserData.lastName,
        homeAddress: parsedUserData.homeAddress,
        countryId: parsedUserData.countryId,
        region: parsedUserData.region,
        phone: parsedUserData.phone,
        profileId,
      }, {transaction});

      await this.identityFileRepository.createAll(identityFiles, {transaction});
      await transaction.commit();
      return await this.userRepository.findById(userId, {
        include: ['identityRequests']
      });
    } catch (error) {
      await transaction.rollback();
      await this.localStorageService.deleteFiles(fileStorages);
      resp.status(500).send('No fue posible guardar los archivos');
    }
  }

  @authorize({
    allowedRoles: [UserRole.ADM, UserRole.SUPER]
  })
  @patch('/users/verify/{id}', {
    summary: 'Accept or reject a user verification',
    responses: userVerificationResponse
  })
  async verifyUser(
    @param.path.string('id') userId: string,
    @requestBody(validateUserRequest)
    userVerificationData: VerifyUserModel
  ): Promise<void> {
    if (!isValidUUID(userId)) {
      throw new HttpErrors.BadRequest('El id de usuario es inválido');
    }

    let user: User;
    try {
      user = await this.userRepository.findById(userId, {
        include: [{
          relation: 'identityRequests',
          scope: {
            order: ['createdAt DESC'],
          }
        }]
      });
    } catch (error) {
      if (error instanceof EntityNotFoundError) {
        throw HttpErrors.NotFound('Usuario no encontrado');
      } else {
        throw error;
      }
    }
    const identityRequest = user.identityRequests?.at(0);

    if (!identityRequest || identityRequest.state !== VerificationState.PENDING) {
      throw HttpErrors.NotFound('El usuario no tiene solicitudes de verificación pendientes');
    }

    await this.identityRequestRepository.updateById(identityRequest.id, {
      state: userVerificationData.accepted ? VerificationState.ACCEPTED : VerificationState.REJECTED,
      comment: userVerificationData.comment
    });

    const notification = userVerificationData.accepted
      ? await this.userService.passiveActiveVerifyNotification(user, true)
      : await this.userService.emailForRejection(user, userVerificationData.comment ?? '');
    await this.emailService.publish(notification);
  }

  @authorize({
    allowedRoles: [UserRole.SUPER]
  })
  @patch('/users/role/{id}', {
    summary: 'Accept or reject a user verification',
    responses: userUpdateRoleResponse
  })
  async updateUserRole(
    @param.path.string('id') userId: string,
    @requestBody(userUpdateRoleRequest)
    userData: UserUpdateRoleModel
  ): Promise<void> {
    if (!isValidUUID(userId)) {
      throw new HttpErrors.BadRequest('El id de usuario es inválido');
    }
    if (!await this.userRepository.exists(userId)) {
      throw new HttpErrors.NotFound('Usuario no encontrado');
    }

    await this.userRepository.updateById(userId, {
      role: userData.role
    });
  }
}
