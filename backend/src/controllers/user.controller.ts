import {authenticate} from '@loopback/authentication';
import {Credentials, TokenServiceBindings, UserServiceBindings} from '@loopback/authentication-jwt';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {Count, Filter, FilterExcludingWhere, Where, repository} from '@loopback/repository';
import {HttpErrors, del, get, getModelSchemaRef, param, patch, post, requestBody, response} from '@loopback/rest';
import {SecurityBindings, UserProfile, securityId} from '@loopback/security';
import {compare, genSalt, hash} from 'bcryptjs';
import _ from 'lodash';
import {DocumentType, UserRole, VerificationFileType} from '../enums';
import {FileStorage, User} from '../models';
import {FileStorageRepository, IdentityFileRepository, IdentityRequestRepository, ProjectRepository, UserCredentialRepository, UserRepository} from '../repositories';
import identityFileStorages from '../seed-data/forCypress/IdentityFileStorages.json';
import {EmailService} from '../services';
import {LocalStorageService} from '../services/local-storage.service';
import {CustomUser, CustomUserService} from '../services/custom-user.service';
import {Paginated} from '../types/general';
import {ChangePassword, ChangeTokenPassword} from '../types/user';
import {CustomJwtService} from './../services/custom-jwt.service';
import {
  changePasswordResponse,
  deleteUserIdentitiesResponse,
  deleteUserResponse,
  getUsersIdResponse,
  loginResponse,
  myselfResponse,
  patchUsersIdResponse,
  preResetResponse,
  qUsers,
  reSendResponse,
  resetPasswordResponse,
  resetUserCredResponse,
  signUpResponse,
  usersResponse,
  validateEmailResponse,
  whoAmIResponse,
} from './responses/user.response';
import {
  ChangePasswordSchema,
  ChangePasswordScheme,
  CredentialsSchema,
  CustomEmail,
  NewTestUser,
  NewTestUserSchema,
  NewTestUserWithVerification,
  NewTestUserWithVerificationSchema,
  NewUserRequest,
  NewUserSchema,
  OnlyEmailSchema,
  OnlyTokenSchema,
  ResendEmailSchema,
} from './schemas/user.schema';

export class UserController {
  constructor(
    @inject(TokenServiceBindings.TOKEN_SERVICE) public jwtService: CustomJwtService,
    @inject(UserServiceBindings.USER_SERVICE) public userService: CustomUserService,
    @inject(SecurityBindings.USER, {optional: true}) public user: UserProfile,
    @repository(UserRepository) protected userRepository: UserRepository,
    @repository(UserCredentialRepository) public userCredentialRepository: UserCredentialRepository,
    @repository(FileStorageRepository) public fileStorageRepository: FileStorageRepository,
    @repository(IdentityRequestRepository) public identityRequestRepository: IdentityRequestRepository,
    @repository(IdentityFileRepository) public identityFileRepository: IdentityFileRepository,
    @repository(ProjectRepository) public projectRepository: ProjectRepository,
    @inject('services.EmailService') private emailService: EmailService,
    @inject('services.LocalStorageService') private localStorageService: LocalStorageService,
  ) { }

  @post('/users/login', {
    summary: 'For user sign in',
    responses: loginResponse,
  })
  async login(
    @requestBody({
      description: 'Email and password required',
      required: true,
      content: {
        'application/json': {
          schema: CredentialsSchema,
        },
      },
    })
    credentials: Credentials & {isAdmin: boolean},
  ): Promise<{token: string, verificationState: string}> {
    const user = await this.userService.verifyCredentials(credentials);
    if (!user.emailVerified || user.blocked) {
      throw new HttpErrors.Locked(credentials.isAdmin ? 'Cuenta no verificada' : 'Account not verified');
    }
    const userProfile = this.userService.convertToUserProfile(user);
    const token = await this.jwtService.generateToken(userProfile);
    const userInDB = await this.userRepository.findById(user.id, {
      include: [{
        relation: 'identityRequests',
        scope: {
          order: ['createdAt DESC'],
        }
      }]
    });

    let verificationState = 'no-requested';
    if (userInDB?.identityRequests && userInDB.identityRequests.length > 0) {
      verificationState = userInDB.identityRequests[0].state;
    }

    return {
      token,
      verificationState
    };
  }

  @post('/resend-email', {
    summary: 'Resend email for verification',
    security: [],
    responses: reSendResponse,
  })
  async reSend(
    @requestBody({
      description: 'Email and password required',
      required: true,
      content: {
        'application/json': {
          schema: ResendEmailSchema,
        },
      },
    })
    credentials: CustomEmail,
  ): Promise<CustomUser> {
    const {email, projectId} = credentials;

    const userEmail = await this.userRepository.findOne({where: {email}});
    if (!userEmail) {
      throw HttpErrors.NotFound("User with this email not found");
    }
    if (userEmail.emailVerified) {
      throw HttpErrors.Locked('User already verified');
    }

    const notification = await this.userService.buildEmailToVerify(
      {id: userEmail.id, email: userEmail.email} as User,
      projectId
    );
    await this.emailService.publish(notification);

    return userEmail as unknown as CustomUser;
  }

  @post('/users/signup', {
    summary: 'Register new user',
    security: [],
    responses: signUpResponse,
  })
  async signUp(
    @requestBody({
      description: 'Email, password and name required',
      required: true,
      content: {
        'application/json': {
          schema: NewUserSchema,
        },
      },
    })
    newUserRequest: NewUserRequest,
  ): Promise<User> {
    const {password, email, projectId} = newUserRequest;
    const userExist = await this.userRepository.findOne({where: {email}});
    if (userExist) {
      throw HttpErrors.BadRequest('The user already exists');
    }

    const passHashed = await hash(password, await genSalt());
    const savedUser = await this.userRepository.create(_.omit(newUserRequest, ['password', 'projectId']));

    const [notification] = await Promise.all([
      this.userService.buildEmailToVerify(savedUser, projectId),
      this.userRepository.userCredentials(savedUser.id).create({password: passHashed, active: true}),
    ]);

    // Intento enviar email de verificación, pero no bloqueo el registro si falla
    try {
      await this.emailService.publish(notification);
    } catch (err) {
      console.error('Error sending verification email (non-blocking):', (err as Error).message);
    }
    return savedUser;
  }

  @post('/users/prereset', {
    summary: 'When some user does not remember the password',
    security: [],
    responses: preResetResponse,
  })
  async preResetPassword(
    @requestBody({
      description: 'User email',
      required: true,
      content: {
        'application/json': {
          schema: OnlyEmailSchema,
        },
      },
    })
    emailRequest: {
      email: string;
      isAdmin: boolean;
      projectId?: string;
    },
  ): Promise<{}> {
    const user = await this.userRepository.findOne({
      where: {email: emailRequest.email},
    });

    if (!user) {
      throw HttpErrors.NotFound(emailRequest.isAdmin ? 'No existe un usuario con ese correo' : 'Email user not found');
    }

    const notification = await this.userService.emailToReset(user, emailRequest.projectId);
    await this.emailService.publish(notification);
    return {};
  }

  @post('/users/reset-password', {
    summary: 'To change password, but token required',
    security: [],
    responses: resetPasswordResponse,
  })
  async resetPassword(
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: ChangePasswordSchema,
        },
      },
    })
    changeUserPassword: ChangeTokenPassword,
  ): Promise<{}> {
    const data = await this.userService.tokenUserVerify(changeUserPassword.token);
    const user = await this.userRepository.findById(data.userId, {
      include: ['userCredentials']
    });

    if (!user.emailVerified || user.blocked) {
      throw HttpErrors.Locked(changeUserPassword.isAdmin ? 'Usuario todavía no verificado' : 'User not verified');
    }
    for (const oldCredential of user.userCredentials ?? []) {
      const match = await compare(changeUserPassword.newPassword, oldCredential.password);
      if (match) {
        throw HttpErrors.BadRequest(changeUserPassword.isAdmin ? 'No se pueden usar contraseñas antiguas' : 'Password has already been used');
      }
    }

    const newPasswordHashed = await hash(changeUserPassword.newPassword, await genSalt());

    await this.userCredentialRepository.updateAll({active: false}, {userId: user.id});
    await this.userRepository.userCredentials(user.id).create({password: newPasswordHashed});
    return {};
  }

  @post('/validate-email', {
    summary: 'From email link',
    security: [],
    responses: validateEmailResponse,
  })
  async validateAccount(
    @requestBody({
      description: 'To validate email of user',
      required: true,
      content: {
        'application/json': {
          schema: OnlyTokenSchema,
        },
      },
    })
    validateUser: {
      token: string;
    },
  ): Promise<{}> {
    const data = await this.userService.tokenUserVerify(validateUser.token);
    const user = await this.userRepository.findById(data.userId);
    if (user.emailVerified) {
      throw HttpErrors.Conflict('Email already confirmed');
    }
    await this.userRepository.updateById(user.id, {emailVerified: true});
    return {};
  }

  @authenticate('jwt')
  @get('/whoAmI', {
    summary: 'To get user id',
    responses: whoAmIResponse,
  })
  async whoAmI(
    @inject(SecurityBindings.USER)
    currentUserProfile: UserProfile,
  ): Promise<{id: string}> {
    return {id: currentUserProfile[securityId]};
  }

  @authenticate('jwt')
  @authorize({
    allowedRoles: [UserRole.ADM, UserRole.SUPER],
  })
  @get('/users/count', {
    summary: 'To get quantity of users related a filter',
    responses: qUsers,
  })
  async count(@param.where(User) where?: Where<User>): Promise<Count> {
    return this.userRepository.count(where);
  }

  @authenticate('jwt')
  @get('/users/{id}', {
    responses: getUsersIdResponse,
  })
  async findById(
    @param.path.string('id') id: string,
    @param.filter(User, {exclude: 'where'}) filter?: FilterExcludingWhere<User>,
  ): Promise<User> {
    // A regular user may only read their own record; ADM/SUPER may read any.
    const isStaff = this.user?.role === UserRole.ADM || this.user?.role === UserRole.SUPER;
    if (!isStaff && this.user?.[securityId] !== id) {
      throw new HttpErrors.Forbidden('Access denied');
    }
    return this.userRepository.findById(id, filter);
  }

  @authenticate('jwt')
  @authorize({
    allowedRoles: [UserRole.ADM, UserRole.SUPER],
  })
  @get('/users', {
    responses: usersResponse,
  })
  async find(@param.filter(User) filter?: Filter<User>): Promise<Paginated<User>> {
    const users = await this.userRepository.findWithCount(filter);

    return {
      data: users.data,
      pageSize: filter?.limit,
      count: users.count
    }
  }

  @authenticate('jwt')
  @patch('/myself', {
    summary: 'To change only some of its own data',
    responses: myselfResponse,
  })
  async myself(
    @inject(SecurityBindings.USER)
    currentUserProfile: UserProfile,
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(User, {
            partial: true,
            // `blocked` is staff-only: a blocked user must not unblock themselves.
            exclude: ['id', 'role', 'emailVerified', 'blocked'],
          }),
        },
      },
    })
    user: User,
  ): Promise<{}> {
    const id = currentUserProfile[securityId];
    try {
      await this.userRepository.updateById(id, user);
      return {};
    } catch (error) {
      throw HttpErrors.BadRequest(error.message);
    }
  }

  @authenticate('jwt')
  @authorize({
    allowedRoles: [UserRole.ADM, UserRole.SUPER],
  })
  @patch('/users/{id}', {
    summary: 'To change user data from ADM or SUPER',
    responses: patchUsersIdResponse,
  })
  async updateById(
    @param.path.string('id') id: string,
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(User, {
            partial: true,
            exclude: ['id'],
          }),
        },
      },
    })
    user: User,
  ): Promise<Object> {
    // Only SUPER may change roles (otherwise an ADM could promote itself), and
    // an ADM may not edit a SUPER account (e.g. change its email to take it over).
    if (this.user?.role !== UserRole.SUPER) {
      if (user.role !== undefined) {
        throw new HttpErrors.Forbidden('Only SUPER can change user roles');
      }
      const target = await this.userRepository.findById(id, {fields: {id: true, role: true}});
      if (target.role === UserRole.SUPER) {
        throw new HttpErrors.Forbidden('Access denied');
      }
    }
    try {
      await this.userRepository.updateById(id, user);
      return {};
    } catch (error) {
      throw HttpErrors.BadRequest(error.message);
    }
  }

  @authenticate('jwt')
  @post('/change-password', {
    summary: 'To change password',
    responses: changePasswordResponse,
  })
  async updateCredentials(
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: ChangePasswordScheme,
        },
      },
    })
    credentials: ChangePassword,
    @inject(SecurityBindings.USER)
    currentUserProfile: UserProfile,
  ): Promise<Object> {
    const {oldPassword, newPassword} = credentials;

    const credentialsFound = await this.userRepository.findCredentials(currentUserProfile[securityId]);
    if (!credentialsFound || credentialsFound.length === 0) {
      throw new HttpErrors.NotFound(credentials.isAdmin ? 'Usuario o credenciales no encontradas' : 'User or credentials not found');
    }
    const activeCredential = credentialsFound.find(cred => cred.active);
    if (!activeCredential) {
      throw new HttpErrors.InternalServerError(credentials.isAdmin ? 'Credenciales activas no encontradas' : 'Active credendials not found');
    }

    const passwordMatched = await compare(oldPassword, activeCredential.password);
    if (!passwordMatched) {
      throw new HttpErrors.Unauthorized(credentials.isAdmin ? 'La contraseña es incorrecta' : 'Wrong old password');
    }
    for (const credential of credentialsFound) {
      const match = await compare(newPassword, credential.password);
      if (match) {
        throw new HttpErrors.BadRequest(credentials.isAdmin ? 'La contraseña es obsoleta' : 'Obsolete password');
      }
    }

    const newPasswordHashed = await hash(newPassword, await genSalt());

    await this.userCredentialRepository.updateById(activeCredential.id, {
      active: false,
    });

    await this.userCredentialRepository.create({userId: activeCredential.userId, password: newPasswordHashed});
    return {};
  }

  @authenticate('jwt')
  @authorize({
    allowedRoles: [UserRole.SUPER],
  })
  @del('/users/{id}', {
    summary: 'Delete user by id, only for SUPER',
    responses: deleteUserResponse
  })
  async deleteById(
    @param.path.string('id') id: string,
  ): Promise<void> {
    try {
      await this.userRepository.updateById(id, {profileId: undefined});
      await this.deleteUserIdentityRequest(id);
      await this.userRepository.userCredentials(id).delete();
      await this.userRepository.deleteById(id);
    } catch (error) {
      throw HttpErrors.BadRequest(error.message);
    }
  }

  @authenticate('jwt')
  @authorize({
    allowedRoles: [UserRole.SUPER],
  })
  @del('/users/{id}/identityRequest', {
    summary: 'Delete user verifications by user id, only for SUPER',
    responses: deleteUserIdentitiesResponse
  })
  async deleteVerificationsById(
    @param.path.string('id') id: string,
  ): Promise<void> {
    try {
      await this.userRepository.updateById(id, {profileId: undefined});
      await this.deleteUserIdentityRequest(id);
    } catch (error) {
      throw HttpErrors.BadRequest(error.message);
    }
  }

  @authenticate('jwt')
  @authorize({
    allowedRoles: [UserRole.SUPER],
  })
  @post('/users')
  @response(200, {
    description: 'User model instance',
    content: {'application/json': {schema: getModelSchemaRef(User)}},
  })
  async create(
    @requestBody({
      content: {
        'application/json': {
          schema: NewTestUserSchema
        },
      },
    })
    user: NewTestUser,
  ): Promise<User> {
    const {password, ...userData} = user;
    const userExist = await this.userRepository.findOne({where: {email: userData.email}});
    if (userExist) {
      throw HttpErrors.BadRequest('The user already exists');
    }

    const passHashed = await hash(password, await genSalt());
    const savedUser = await this.userRepository.create(userData);
    await this.userRepository.userCredentials(savedUser.id).create({password: passHashed, active: true});

    return savedUser;
  }

  @authenticate('jwt')
  @authorize({
    allowedRoles: [UserRole.SUPER],
  })
  @post('/users/test')
  @response(200, {
    description: 'User model instance',
    content: {'application/json': {schema: getModelSchemaRef(User)}},
  })
  async createWithVerifications(
    @requestBody({
      content: {
        'application/json': {
          schema: NewTestUserWithVerificationSchema
        },
      },
    })
    user: NewTestUserWithVerification,
  ): Promise<User> {
    const {password, verificationState, ...userData} = user;
    const userExist = await this.userRepository.findOne({where: {email: userData.email}});
    if (userExist) {
      throw HttpErrors.BadRequest('The user already exists');
    }

    const passHashed = await hash(password, await genSalt());
    const savedUser = await this.userRepository.create({
      ...userData,
      homeAddress: '48 Sheridan Way',
      region: 'Alibori',
      countryId: 'c8159c25-3123-4d0d-9b9e-c9ff89c73df6',
      phone: '+994 489 505 4289'
    });
    await this.userRepository.userCredentials(savedUser.id).create({password: passHashed, active: true});
    const idRequest = await this.userRepository.identityRequests(savedUser.id).create({
      state: verificationState,
      documentType: DocumentType.DNI,
      documentNumber: '123456'
    });

    const files: (Partial<FileStorage> & {tag: string})[] = [];

    for (const file of identityFileStorages) {
      const key = await hash(password, await genSalt());

      files.push({
        ...file,
        key
      })
    }

    const savedFiles = await this.fileStorageRepository.createAll(files.map(file => _.omit(file, 'tag')));

    await this.identityFileRepository.createAll(savedFiles.map((file, index) => ({
      identityRequestId: idRequest.id,
      fileStorageId: file.id,
      tag: files[index].tag as VerificationFileType,
    })));

    return savedUser;
  }

  @authenticate('jwt')
  @authorize({
    allowedRoles: [UserRole.SUPER],
  })
  @del('/users/test/{id}', {
    summary: 'Delete test users by id except files in S3, only for SUPER',
    responses: deleteUserResponse
  })
  async deleteByIdTest(
    @param.path.string('id') id: string,
  ): Promise<void> {
    try {
      const identityRequests = await this.userRepository.identityRequests(id).find();

      if (identityRequests.length > 0) {
        for (const identityRequest of identityRequests) {
          const identityFiles = await this.identityRequestRepository.identityFiles(identityRequest.id).find({
            include: ['fileStorage']
          });

          for (const identityFile of identityFiles) {
            await this.identityFileRepository.deleteById(identityFile.id);
            await this.fileStorageRepository.deleteById(identityFile.fileStorageId);
          }
        }
      }

      await this.userRepository.identityRequests(id).delete();
      await this.userRepository.userCredentials(id).delete();
      await this.userRepository.deleteById(id);
    } catch (error) {
      throw HttpErrors.BadRequest(error.message);
    }
  }

  @authenticate('jwt')
  @authorize({
    allowedRoles: [UserRole.SUPER],
  })
  @get('/users/reset-credentials/{id}', {
    responses: resetUserCredResponse
  })
  async resetCredentials(
    @param.path.string('id') id: string,
  ): Promise<void> {
    try {
      const credentials = await this.userCredentialRepository.find({
        where: {userId: id},
        order: ['createdAt ASC'],
      })
      if (credentials && credentials.length > 1) {
        const firstCred = credentials.shift();
        await this.userCredentialRepository.deleteAll({
          id: {inq: credentials.map(c => c.id)}
        });
        await this.userCredentialRepository.updateById(firstCred!.id, {active: true});
      }
    } catch (error) {
      throw HttpErrors.BadRequest(error.message);
    }
  }

  private async deleteUserIdentityRequest(id: string) {
    const identityRequests = await this.userRepository.identityRequests(id).find({
      include: ['identityFiles']
    });

    if (identityRequests.length > 0) {
      const files = await this.fileStorageRepository.find({
        where: {
          id: {
            inq: identityRequests.flatMap(i => i.identityFiles?.map(f => f.fileStorageId) ?? [])
          }
        }
      });
      for (const identityRequest of identityRequests) {
        await this.identityRequestRepository.identityFiles(identityRequest.id).delete();
      }
      await this.localStorageService.deleteFiles(files);
    }

    await this.userRepository.identityRequests(id).delete();
  }
}
