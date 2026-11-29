import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {Filter, FilterExcludingWhere, repository} from '@loopback/repository';
import {del, get, HttpErrors, param, patch, post, Request, requestBody, Response, RestBindings} from '@loopback/rest';
import {SecurityBindings, securityId, UserProfile} from '@loopback/security';
import {PublicKey} from '@solana/web3.js';
import moment from 'moment';
import {deleteProjectsById} from '../__tests__/helpers/project.helpers';
import {ProjectState, UserRole} from '../enums';
import {Audit, FileStorage, Project} from '../models';
import {CampaignRepository, ColorPaletteRepository, CompanyRepository, FontRepository, LocationRepository, ProjectFileStorageRepository, ProjectRepository, TokenRepository, UserRepository} from '../repositories';
import {SolanaPublishService} from '../services/solana-publish.service';
import {LocalStorageService} from '../services/local-storage.service';
import {ProjectService} from '../services/project.service';
import {ProjectCleanupService, SoftDeleteProjectRequest, RestoreProjectRequest, PermanentDeleteProjectRequest} from '../services/project-cleanup.service';
import {FileType} from '../types/files';
import {Paginated} from '../types/general';
import {PROD_MODE} from '../utils/others';
import {parseFormData} from '../utils/services';
import {isValidUUID, validateWithSchema} from '../utils/validations';
import {NewAuditRequest} from './requests/audit.request';
import {SingleFileRequest, SingleFileWithDescriptionRequest} from './requests/file.request';
import {PatchProjectRequest} from './requests/project.request';
import {deleteProjectImageResponse, deleteProjectResponse, getActiveProjectsResponse, getProjectByIdResponse, getProjectResponse, newProjectAuditResponse, newProjectResponse, patchProjectImageResponse, patchProjectPublishResponse, patchProjectResponse, patchProjectVisitResponse, postProjectAddDocumentResponse, softDeleteProjectResponse, restoreProjectResponse, permanentDeleteProjectResponse, getArchivedProjectsResponse} from './responses/project.response';
import {AuditModel, auditSchema} from './schemas/audit.schema';
import {fullProjectSchema, UpdateProjectModel} from './schemas/project.schema';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER]
})
export class ProjectController {

  constructor(
    @repository(ProjectRepository)
    private projectRepository: ProjectRepository,
    @repository(CompanyRepository)
    private companyRepository: CompanyRepository,
    @repository(CampaignRepository)
    private campaignRepository: CampaignRepository,
    @repository(LocationRepository)
    private locationRepository: LocationRepository,
    @repository(TokenRepository)
    private tokenRepository: TokenRepository,
    @repository(ProjectFileStorageRepository)
    private projectFileStorageRepository: ProjectFileStorageRepository,
    @repository(UserRepository)
    private userRepository: UserRepository,
    @repository(ColorPaletteRepository)
    private colorPaletteRepository: ColorPaletteRepository,
    @repository(FontRepository)
    private fontRepository: FontRepository,
    @inject('services.LocalStorageService')
    private localStorageService: LocalStorageService,
    @inject('services.SolanaPublishService')
    private solanaPublishService: SolanaPublishService,
    @inject('services.ProjectService')
    private projectService: ProjectService,
    @inject('services.ProjectCleanupService')
    private projectCleanupService: ProjectCleanupService,
  ) {
  }

  @get('/projects', {
    responses: getProjectResponse
  })
  async findAll(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
    @param.filter(Project, {exclude: 'include'}) filter?: Filter<Project>,
  ): Promise<Paginated<Project>> {
    resp.setTimeout(300000);
    const userId = currentUserProfile[securityId];
    const user = await this.userRepository.findById(userId);

    filter = filter ?? {};
    filter.include = [];
    filter.where = {
      ...filter.where,
      deletedAt: {eq: null},
    } as any;
    if (user.role === UserRole.ADM) {
      filter.include.push({
        relation: 'company',
        scope: {
          where: {userId},
          include: [{
            relation: 'user'
          }]
        }
      })
    } else {
      filter.include.push({
        relation: 'company',
        scope: {
          include: [{
            relation: 'user'
          }]
        }
      });
    }

    const projects = await this.projectRepository.findWithCount(filter);

    const addNewFilter: Filter<Project> = {
      where: {id: {inq: projects.data.map(p => p.id)}},
      order: filter.order,
      include: [
        {
          relation: 'campaigns',
          scope: {
            include: [{
              relation: 'payments',
            }, {
              relation: 'periodicPayments'
            }, {
              relation: 'milestones'
            }]
          }
        },
        {relation: 'tokens'},
        {
          relation: 'company',
          scope: {
            include: [{
              relation: 'user'
            }]
          }
        },
        {
          relation: 'news',
          scope: {
            include: [{
              relation: 'newFileStorages',
              scope: {
                include: [{
                  relation: 'fileStorage'
                }]
              }
            }]
          }
        }
      ]
    }

    const projectsWithNews = await this.projectRepository.find(addNewFilter);
    for (const project of projectsWithNews) {
      await this.projectService.replaceDataByContract(project);
    }

    return {
      data: projectsWithNews,
      count: projects.count,
      pageSize: filter.limit,
    }
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/active-projects', {
    responses: getActiveProjectsResponse
  })
  async getAllActive(
    @param.filter(Project) filter?: Filter<Project>
  ): Promise<Paginated<Project>> {
    filter = filter ?? {};

    filter.where = {
      ...filter.where,
      state: ProjectState.ACTIVE,
      deletedAt: {eq: null},
    } as any;

    const projects = await this.projectRepository.find(filter);
    const count = await this.projectRepository.count(filter.where);

    return {
      data: projects,
      count: count.count,
      pageSize: filter.limit,
    }
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/projects/{id}', {
    responses: getProjectByIdResponse
  })
  async get(
    @param.path.string('id') id: string,
    @param.filter(Project, {exclude: 'where'}) filter?: FilterExcludingWhere<Project>
  ): Promise<Project> {
    if (!isValidUUID(id)) {
      throw new HttpErrors.BadRequest('Id de proyecto inválido');
    }

    const project = await this.projectRepository.findOne({
      where: {id, deletedAt: {eq: null}} as any,
      ...filter,
    });

    if (!project) {
      throw new HttpErrors.NotFound('No se encuentra el proyecto');
    }

    await this.projectService.replaceDataByContract(project);
    return project;
  }

  @authenticate.skip()
  @authorize.skip()
  @patch('/projects/visits/{id}', {
    responses: patchProjectVisitResponse
  })
  async countNewVisit(
    @param.path.string('id') id: string,
  ): Promise<void> {
    if (!isValidUUID(id)) {
      throw new HttpErrors.BadRequest('Id de proyecto inválido');
    }
    const project = await this.projectRepository.findById(id);
    await this.projectRepository.visits(project.id).create({});
  }

  @post('/projects', {
    summary: 'Create new empty project',
    responses: newProjectResponse
  })
  async create(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
  ): Promise<Project> {
    const userId = currentUserProfile[securityId];

    const company = await this.companyRepository.create({userId});
    const project = await this.projectRepository.create({companyId: company.id});
    await this.campaignRepository.create({projectId: project.id});
    await this.tokenRepository.create({projectId: project.id});
    return this.projectRepository.findById(project.id, {
      include: ['company', 'campaigns', 'tokens']
    });
  }

  @patch('/projects/{id}', {
    summary: 'Update the main data of a project (no files)',
    responses: patchProjectResponse
  })
  async updateProject(
    @param.path.string('id') id: string,
    @requestBody(PatchProjectRequest)
    request: UpdateProjectModel,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
  ): Promise<void> {
    const project = await this.verifyProject(currentUserProfile, id);
    if (request.colorPaletteId && !(await this.colorPaletteRepository.exists(request.colorPaletteId))) {
      throw new HttpErrors.UnprocessableEntity('Id de paleta de colores inválido')
    }
    if (request.fontId && !(await this.fontRepository.exists(request.fontId))) {
      throw new HttpErrors.UnprocessableEntity('Id de fuente de letra inválido')
    }

    const {location, ...textRequest} = request;
    if (Object.keys(textRequest).length > 0) {
      await this.projectRepository.updateById(project.id, textRequest);
    }

    if (location) {
      const existingLocation = (await this.projectRepository.locations(project.id).find())[0];
      if (existingLocation) {
        await this.locationRepository.updateById(existingLocation.id, {
          lat: location.lat.toString(),
          lng: location.lng.toString(),
          address: location.address
        })
      } else {
        await this.projectRepository.locations(project.id).create({
          lat: location.lat.toString(),
          lng: location.lng.toString(),
          address: location.address
        })
      }
    }
  }

  @post('/projects/{id}/audit', {
    summary: 'Create new audit for project',
    responses: newProjectAuditResponse
  })
  async createAudit(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.path.string('id') id: string,
    @requestBody(NewAuditRequest)
    request: Request,
    @inject(RestBindings.Http.RESPONSE)
    resp: Response,
  ): Promise<Audit | void> {
    const project = await this.verifyProject(currentUserProfile, id);

    await parseFormData(request, resp, [
      {name: 'auditImage', maxCount: 1},
    ]);
    const {auditData} = request.body;

    if (!auditData) {
      throw new HttpErrors.UnprocessableEntity('No se han enviado los datos');
    }
    const parsedAuditData: AuditModel = JSON.parse(auditData);

    const validation = validateWithSchema(auditSchema, parsedAuditData);
    if (!validation.valid) {
      resp.status(422).send(validation.errors);
      return;
    }

    const files = request.files as {
      [field: string]: Express.Multer.File[]
    } | undefined;

    if (!files?.auditImage) {
      throw new HttpErrors.UnprocessableEntity('Se requiere la imagen');
    }

    const transaction = await this.companyRepository.dataSource.beginTransaction({
      isolationLevel: 'READ COMMITTED'
    });

    const fileStorages: FileStorage[] = [];
    try {
      const fileStorage = (await this.localStorageService.uploadAndRegisterFile(files.auditImage, 'image'))[0];
      fileStorages.push(fileStorage);

      const audit = await this.projectRepository.audits(project.id).create({
        ...parsedAuditData,
        imageId: fileStorage.id
      }, {transaction});
      await transaction.commit();
      return audit;
    } catch (error) {
      await transaction.rollback();
      await this.localStorageService.deleteFiles(fileStorages);
      resp.status(500).send('No fue posible guardar los archivos');
      return;
    }
  }

  @post('/projects/{id}/headerImage', {
    summary: 'Create or update the project header image',
    responses: patchProjectImageResponse
  })
  async updateProjectHeaderImage(
    @param.path.string('id') id: string,
    @requestBody(SingleFileRequest('headerImage'))
    request: Request,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    await this.updateProjectFile(currentUserProfile, id, request, resp, 'headerImage', 'image');
  }

  @del('/projects/{id}/headerImage', {
    summary: 'Delete the project header image',
    responses: deleteProjectImageResponse
  })
  async deleteProjectHeaderImage(
    @param.path.string('id') id: string,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    await this.deleteProjectFile(currentUserProfile, id, resp, 'headerImage');
  }

  @post('/projects/{id}/newsImage', {
    summary: 'Create or update the project news image',
    responses: patchProjectImageResponse
  })
  async updateProjectNewsImage(
    @param.path.string('id') id: string,
    @requestBody(SingleFileRequest('newsImage'))
    request: Request,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    await this.updateProjectFile(currentUserProfile, id, request, resp, 'newsImage', 'image');
  }

  @del('/projects/{id}/newsImage', {
    summary: 'Delete the project news image',
    responses: deleteProjectImageResponse
  })
  async deleteProjectNewsImage(
    @param.path.string('id') id: string,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    await this.deleteProjectFile(currentUserProfile, id, resp, 'newsImage');
  }

  @post('/projects/{id}/salesImage', {
    summary: 'Create or update the project sales information image',
    responses: patchProjectImageResponse
  })
  async updateProjectSalesImage(
    @param.path.string('id') id: string,
    @requestBody(SingleFileRequest('salesImage'))
    request: Request,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    await this.updateProjectFile(currentUserProfile, id, request, resp, 'salesImage', 'image');
  }

  @del('/projects/{id}/salesImage', {
    summary: 'Delete the project sales information image',
    responses: deleteProjectImageResponse
  })
  async deleteProjectSalesImage(
    @param.path.string('id') id: string,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    await this.deleteProjectFile(currentUserProfile, id, resp, 'salesImage');
  }

  @post('/projects/{id}/paper', {
    summary: 'Create or update the project paper document',
    responses: patchProjectImageResponse
  })
  async updateProjectPaperDocument(
    @param.path.string('id') id: string,
    @requestBody(SingleFileRequest('paper'))
    request: Request,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<FileStorage | FileStorage[] | void> {
    return this.updateProjectFile(currentUserProfile, id, request, resp, 'paper', 'document');
  }

  @del('/projects/{id}/paper', {
    summary: 'Delete the project paper',
    responses: deleteProjectImageResponse
  })
  async deleteProjectPaper(
    @param.path.string('id') id: string,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    await this.deleteProjectFile(currentUserProfile, id, resp, 'paper');
  }

  @post('/projects/{id}/addDocuments', {
    summary: 'Upload an project additional document',
    responses: postProjectAddDocumentResponse
  })
  async updateProjectAdditionalDocuments(
    @param.path.string('id') id: string,
    @requestBody(SingleFileWithDescriptionRequest('addDocuments'))
    request: Request,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<FileStorage | FileStorage[] | void> {
    const project = await this.verifyProject(currentUserProfile, id);

    const filesInDB = await this.projectFileStorageRepository.count({
      projectId: project.id,
      tag: 'addDocuments',
    });

    if (filesInDB.count >= 10) {
      throw HttpErrors.BadRequest('Solo se pueden subir 10 archivos adicionales al proyecto');
    }

    await parseFormData(
      request, resp, [{
        name: 'addDocuments', maxCount: 1,
      }]
    );

    const files = request.files as {
      [field: string]: Express.Multer.File[]
    } | undefined

    const description: string = request.body.description;

    if (!description || description.length > 64) {
      throw HttpErrors.UnprocessableEntity('La descripción es obligatoria y debe tener un máximo de 64 caracteres');
    }

    if (!files?.addDocuments) {
      throw HttpErrors.UnprocessableEntity('El archivo es obligatorio');
    }

    const transaction = await this.projectFileStorageRepository.dataSource.beginTransaction({
      isolationLevel: 'READ COMMITTED'
    });

    const fileStorages: FileStorage[] = [];

    try {
      const fileStorage = await this.localStorageService.uploadAndRegisterFile(files.addDocuments, 'mixed');
      fileStorages.push(...fileStorage);

      await this.projectFileStorageRepository.createAll(
        fileStorage.map(f => ({
          fileStorageId: f.id,
          projectId: project.id,
          tag: 'addDocuments',
          description
        })), {transaction});

      await transaction.commit();
      return fileStorage.length === 1 ? fileStorages[0] : fileStorage;
    } catch (error) {
      await transaction.rollback();
      await this.localStorageService.deleteFiles(fileStorages);
      if (error instanceof HttpErrors.BadRequest) {
        throw error;
      }
      resp.status(500).send('No fue posible guardar los archivos');
    }
  }

  @del('/projects/{id}/addDocuments/{fileId}', {
    summary: 'Delete the project additional documents',
    responses: deleteProjectImageResponse
  })
  async deleteProjectAdditionalDocuments(
    @param.path.string('id') id: string,
    @param.path.string('fileId', {schema: {type: 'string', format: 'uuid'}}) fileId: string,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    const project = await this.verifyProject(currentUserProfile, id);
    const foundFiles = await this.projectFileStorageRepository.find({
      where: {
        id: fileId,
        projectId: project.id,
        tag: 'addDocuments',
      },
      include: ['fileStorage']
    });

    if (foundFiles.length === 0 || !foundFiles[0].fileStorage) {
      throw HttpErrors.NotFound('No se encontró el archivo');
    }

    const projectFile = foundFiles[0];

    try {
      await this.projectFileStorageRepository.deleteById(projectFile.id);
      await this.localStorageService.deleteFiles([projectFile.fileStorage]);
    } catch (error) {
      resp.status(500).send('No fue posible elimiar los archivos');
    }
  }

  @patch('/projects/{id}/publish', {
    summary: 'Validate data and request project publication',
    responses: patchProjectPublishResponse
  })
  async publish(
    @param.path.string('id') id: string,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    resp.setTimeout(300000);
    const project = await this.verifyProject(currentUserProfile, id);

    const fullProject = await this.projectRepository.findById(project.id, {
      include: [
        {relation: 'company'},
        {relation: 'audits'},
        {relation: 'tokens'},
        {relation: 'locations'},
        {relation: 'campaigns'},
        {
          relation: 'projectFileStorages',
          scope: {
            where: {tag: {neq: 'addDocuments'}}
          }
        }
      ]
    });

    const company = await this.companyRepository.findById(fullProject.company.id, {
      include: ['locations', 'teamMembers', 'channels', 'companyFileStorages']
    });
    fullProject.company = company;

    const campaigns = await this.campaignRepository.originalFind({
      where: {projectId: project.id},
      include: [
        {relation: 'milestones'},
        {
          relation: 'payments',
          scope: {
            order: ['paymentDate ASC']
          }
        },
        {relation: 'periodicPayments'},
        {relation: 'campaignFileStorages'}
      ]
    });
    fullProject.campaigns = campaigns;

    const validation = validateWithSchema(fullProjectSchema(fullProject.isPermanent ?? false), fullProject);
    if (!validation.valid) {
      resp.status(422).send(validation.errors);
      return;
    }

    const errors = [];

    if (fullProject.campaigns[0].startDate! < new Date()) {
      errors.push({
        message: 'La fecha de inicio de la campaña debe ser posterior a hoy'
      });
    }

    const mStart = moment(fullProject.campaigns[0].startDate);
    const mEnd = moment(fullProject.campaigns[0].endDate);

    const duration = mEnd.diff(mStart, 'months', true);
    if (duration > 24) {
      errors.push({
        message: 'La ICO no puede durar más de 24 meses'
      });
    }

    if (!fullProject.isPermanent) {
      if (campaigns[0].payments![0].paymentDate <= campaigns[0].endDate!) {
        errors.push({
          message: 'Los pagos deben iniciar después de terminada la ICO'
        });
      }

      const totalPayment = campaigns[0].payments!.reduce((acc, curr) => acc + curr.ratio, 0)
      if (totalPayment > 100) {
        errors.push({
          message: 'La suma de los porcentajes de capital estimado a devolver no debe exceder el 100%'
        });
      }
    }

    if (fullProject.isPermanent && campaigns[0].periodicPayments![0].startPaymentDate! <= campaigns[0].endDate!) {
      errors.push({
        message: 'Los pagos deben iniciar después de terminada la ICO'
      });
    }

    if (campaigns[0].fundraisingGoal! > fullProject.tokens![0].supply! * fullProject.tokens![0].price!) {
      errors.push({
        message: 'No hay suficientes tokens para cubrir la meta de recaudación'
      });
    }

    try {
      new PublicKey(project.recoveryWallet!);
    } catch {
      errors.push({
        message: 'La dirección de la billetera de recaudación es inválida'
      });
    }

    // Project tokens must be backed by collateral (same rule SolanaPublishService enforces).
    const collateralAmount = Math.floor((campaigns[0].warranty ?? 0) * (campaigns[0].fundraisingGoal ?? 0) / 100);
    if (!(collateralAmount > 0)) {
      errors.push({
        message: 'La campaña necesita una garantía (colateral) mayor a 0: los tokens de proyecto requieren colateral'
      });
    }

    if (errors.length > 0) {
      resp.status(422).send(errors);
      return;
    }

    const userId = currentUserProfile[securityId];
    const user = await this.userRepository.findById(userId);

    if (user.role === UserRole.ADM) {
      return this.projectRepository.updateById(project.id, {
        state: ProjectState.IN_POST_REQUEST
      });
    }

    try {
      await this.solanaPublishService.publish({
        legacyProjectId: project.id,
        project,
        token: fullProject.tokens![0],
        campaign: fullProject.campaigns![0],
        callerRole: user.role,
      });
    } catch (error) {
      console.log(error)
      const message = {
        message: 'No fue posible publicar el proyecto',
        details: error instanceof Error ? error.message : String(error)
      };

      if (PROD_MODE) {
        message.details = '';
      }
      resp.status(500).send(message);
      return;
    }
  }

  @del('/projects/{id}', {
    summary: 'Delete a draft or in post request project by ID',
    responses: deleteProjectResponse
  })
  async deleteDraftProject(
    @param.path.string('id') id: string,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    const project = await this.verifyProject(currentUserProfile, id);

    const filesToDelete = await this.projectService.findAllProjectFiles(project.id);

    const transaction = await this.projectRepository.dataSource.beginTransaction({
      isolationLevel: 'READ COMMITTED'
    });

    try {
      await deleteProjectsById([id], transaction);
      if (filesToDelete.length > 0) {
        await this.localStorageService.deleteFiles(filesToDelete, transaction);
      }
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      resp.status(500).send('No fue posible eliminar el proyecto');
    }
  }

  @authorize({
    allowedRoles: [UserRole.SUPER]
  })
  @del('/projects/test/{id}')
  async deleteTestProject(
    @param.path.string('id', {schema: {type: 'string', format: 'uuid'}}) id: string,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    const filesToDelete = await this.projectService.findAllProjectFiles(id);

    const transaction = await this.projectRepository.dataSource.beginTransaction({
      isolationLevel: 'READ COMMITTED'
    });

    try {
      await deleteProjectsById([id], transaction);
      if (filesToDelete.length > 0) {
        await this.localStorageService.deleteFiles(filesToDelete, transaction);
      }
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      resp.status(500).send('No fue posible eliminar el proyecto');
    }
  }

  @authorize({
    allowedRoles: [UserRole.SUPER]
  })
  @post('/projects/admin/{id}/soft-delete', {
    summary: 'Soft-delete a project by ID (SUPER only)',
    responses: softDeleteProjectResponse
  })
  async softDeleteProject(
    @param.path.string('id') id: string,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['reason'],
            properties: {
              reason: {type: 'string', maxLength: 256}
            }
          }
        }
      }
    })
    request: SoftDeleteProjectRequest,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    if (!isValidUUID(id)) {
      throw new HttpErrors.BadRequest('Id de proyecto inválido');
    }

    const userId = currentUserProfile[securityId];
    try {
      await this.projectCleanupService.softDelete(id, userId, request.reason);
      resp.status(200).send({message: 'Proyecto marcado para eliminación'});
    } catch (error) {
      if (error instanceof HttpErrors.HttpError) {
        throw error;
      }
      resp.status(500).send('No fue posible marcar el proyecto para eliminación');
    }
  }

  @authorize({
    allowedRoles: [UserRole.SUPER]
  })
  @post('/projects/admin/{id}/restore', {
    summary: 'Restore a soft-deleted project by ID (SUPER only)',
    responses: restoreProjectResponse
  })
  async restoreProject(
    @param.path.string('id') id: string,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              reason: {type: 'string', maxLength: 256}
            }
          }
        }
      }
    })
    request: RestoreProjectRequest,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    if (!isValidUUID(id)) {
      throw new HttpErrors.BadRequest('Id de proyecto inválido');
    }

    const userId = currentUserProfile[securityId];
    try {
      await this.projectCleanupService.restore(id, userId, request.reason);
      resp.status(200).send({message: 'Proyecto restaurado'});
    } catch (error) {
      if (error instanceof HttpErrors.HttpError) {
        throw error;
      }
      resp.status(500).send('No fue posible restaurar el proyecto');
    }
  }

  @authorize({
    allowedRoles: [UserRole.SUPER]
  })
  @del('/projects/admin/{id}/permanent', {
    summary: 'Permanently delete a soft-deleted project after retention period (SUPER only)',
    responses: permanentDeleteProjectResponse
  })
  async permanentDeleteProject(
    @param.path.string('id') id: string,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['reason'],
            properties: {
              reason: {type: 'string', maxLength: 256}
            }
          }
        }
      }
    })
    request: PermanentDeleteProjectRequest,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
  ): Promise<void> {
    if (!isValidUUID(id)) {
      throw new HttpErrors.BadRequest('Id de proyecto inválido');
    }

    const userId = currentUserProfile[securityId];
    try {
      await this.projectCleanupService.hardDelete(id, userId, request.reason);
      resp.status(204).send();
    } catch (error) {
      if (error instanceof HttpErrors.HttpError) {
        throw error;
      }
      resp.status(500).send('No fue posible eliminar el proyecto permanentemente');
    }
  }

  @authorize({
    allowedRoles: [UserRole.SUPER]
  })
  @get('/projects/admin/archived', {
    summary: 'List soft-deleted projects (SUPER only)',
    responses: getArchivedProjectsResponse
  })
  async findArchivedProjects(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE) resp: Response,
    @param.filter(Project, {exclude: 'include'}) filter?: Filter<Project>,
  ): Promise<Paginated<Project>> {
    resp.setTimeout(300000);
    const projects = await this.projectCleanupService.findArchived(filter);

    for (const project of projects.data) {
      await this.projectService.replaceDataByContract(project);
    }

    return {
      data: projects.data,
      count: projects.count,
      pageSize: filter?.limit,
    };
  }


  private async updateProjectFile(currentUserProfile: UserProfile, projectId: string, request: Request, resp: Response, tag: string, fileType: FileType) {
    const project = await this.verifyProject(currentUserProfile, projectId);

    await parseFormData(request, resp, [
      {name: tag, maxCount: 1},
    ]);

    const files = request.files as {
      [field: string]: Express.Multer.File[]
    } | undefined

    if (!files?.[tag]) {
      throw HttpErrors.UnprocessableEntity('El archivo es obligatorio');
    }

    const transaction = await this.projectFileStorageRepository.dataSource.beginTransaction({
      isolationLevel: 'READ COMMITTED'
    });

    const fileStorages: FileStorage[] = [];

    try {
      const previousFiles = await this.projectFileStorageRepository.find({
        where: {projectId: project.id, tag},
        include: ['fileStorage']
      });

      const fileStorage = await this.localStorageService.uploadAndRegisterFile(files[tag], fileType);
      fileStorages.push(...fileStorage);

      await this.projectFileStorageRepository.createAll(
        fileStorage.map(f => ({
          fileStorageId: f.id,
          projectId: project.id,
          tag
        })), {transaction});

      await transaction.commit();

      if (previousFiles.length > 0) {
        await this.projectFileStorageRepository.deleteAll({
          id: {inq: previousFiles.map(f => f.id)}
        });

        await this.localStorageService.deleteFiles(
          previousFiles.map(file => file.fileStorage)
        );
      }

      return fileStorage.length === 1 ? fileStorage[0] : fileStorage
    } catch (error) {
      await transaction.rollback();
      await this.localStorageService.deleteFiles(fileStorages);
      if (error instanceof HttpErrors.BadRequest) {
        throw error;
      }
      resp.status(500).send('No fue posible guardar los archivos');
    }
  }

  private async deleteProjectFile(currentUserProfile: UserProfile, projectId: string, resp: Response, tag: string) {
    const project = await this.verifyProject(currentUserProfile, projectId);
    const projectFiles = await this.projectFileStorageRepository.find({
      where: {projectId: project.id, tag},
      include: ['fileStorage']
    });

    if (projectFiles.length > 0) {
      try {
        await this.projectFileStorageRepository.deleteAll({
          id: {inq: projectFiles.map(f => f.id)}
        });
        await this.localStorageService.deleteFiles(projectFiles.map(f => f.fileStorage));
      } catch (error) {
        resp.status(500).send('No fue posible elimiar los archivos');
      }
    } else {
      throw HttpErrors.NotFound("No se encontró el archivo")
    }
  }

  private async verifyProject(currentUserProfile: UserProfile, projectId: string, verifyState = true) {
    const userId = currentUserProfile[securityId];

    if (!isValidUUID(projectId)) {
      throw HttpErrors.BadRequest('Id de proyecto inválido');
    }

    let filter: Filter<Project> = {
      where: {id: projectId},
      include: [{
        relation: 'company',
        scope: {
          where: {userId}
        }
      }]
    };
    const user = await this.userRepository.findById(userId);
    if (user.role === UserRole.SUPER) {
      filter = {where: {id: projectId}, include: ['company']}
    }

    const project = (await this.projectRepository.findWithResolver(filter))[0];

    if (!project) {
      throw HttpErrors.NotFound('No se encuentra el proyecto');
    }
    if (verifyState && project.state !== ProjectState.DRAFT && project.state !== ProjectState.IN_POST_REQUEST) {
      throw HttpErrors.Conflict('El proyecto ya fué publicado, no se puede modificar ni eliminar');
    }

    return project;
  }
}
