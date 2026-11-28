// Uncomment these imports to begin using these cool features!

import {authenticate} from '@loopback/authentication';
import {UserRepository} from '@loopback/authentication-jwt';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {Filter, repository} from '@loopback/repository';
import {del, get, HttpErrors, param, patch, post, Request, requestBody, Response, RestBindings} from '@loopback/rest';
import {SecurityBindings, securityId, UserProfile} from '@loopback/security';
import _ from 'lodash';
import {Transaction} from '../../node_modules/loopback-datasource-juggler/types/transaction-mixin';
import {NewState, ProjectState, UserRole} from '../enums';
import {FileStorage, New, NewFileStorageWithRelations, Project} from '../models';
import {NewFileStorageRepository, NewRepository, ProjectRepository} from '../repositories';
import {HtmlSanitizerService} from '../services';
import {LocalStorageService} from '../services/local-storage.service';
import {FileType} from '../types/files';
import {Paginated} from '../types/general';
import {PROD_MODE} from '../utils/others';
import {parseFormData} from '../utils/services';
import {validateWithSchema} from '../utils/validations';
import {DraftNewRequest, NewNewRequest} from './requests/new.request';
import {deleteNewResponse, draftNewResponse, getNewsByIdResponse, getNewsResponse, getNewTagsResponse, patchNewResponse, publishNewResponse} from './responses/new.response';
import {fullNewSchema, NewModel, newSchema} from './schemas/new.schema';

// import {inject} from '@loopback/core';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER]
})
export class NewControllerController {

  constructor(
    @repository(NewRepository)
    private newRepository: NewRepository,
    @repository(NewFileStorageRepository)
    private newFileStorageRepository: NewFileStorageRepository,
    @repository(ProjectRepository)
    private projectRepository: ProjectRepository,
    @repository(UserRepository)
    private userRepository: UserRepository,
    @inject('services.LocalStorageService')
    private localStorageService: LocalStorageService,
    @inject('services.HtmlSanitizerService')
    private htmlSanitizerService: HtmlSanitizerService,
  ) {
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/news', {
    responses: getNewsResponse
  })
  async findAll(
    @param.filter(New) filter?: Filter<New>,
  ): Promise<Paginated<New>> {
    filter = filter ?? {};
    filter.where = {
      ...filter.where,
      state: NewState.PUBLISHED,
      postDate: {lt: new Date()}
    }

    const news = await this.newRepository.findWithCount(filter);
    return {
      data: news.data,
      count: news.count,
      pageSize: filter?.limit,
    }
  }

  @get('/news-admin', {
    summary: 'Find all draft and published news for admin and super',
    responses: getNewsResponse
  })
  async findForAdmin(
    @param.filter(New) filter?: Filter<New>,
  ): Promise<Paginated<New>> {
    const news = await this.newRepository.find(filter);
    const count = await this.newRepository.count(filter?.where);

    return {
      data: news,
      count: count.count,
      pageSize: filter?.limit,
    }
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/news/{id}', {
    responses: getNewsByIdResponse
  })
  async findById(
    @param.path.string('id', {schema: {type: 'string', format: 'uuid'}}) id: string,
    @param.filter(New, {exclude: 'where'}) filter?: Filter<New>,
  ): Promise<New> {
    return this.newRepository.findById(id, filter);
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/new-tags', {
    responses: getNewTagsResponse
  })
  async findAllTags(): Promise<String[]> {
    const news = await this.newRepository.find();

    const tags = news.flatMap(ne => ne.tags);

    return tags;
  }

  @post('/news', {
    summary: 'Create a draft new for a project or PosotiMinter',
    responses: draftNewResponse,
  })
  async create(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @requestBody(DraftNewRequest)
    request?: {projectId: string},
  ): Promise<New> {
    await this.verifyProject(currentUserProfile, request?.projectId);

    const savedNew = await this.newRepository.create(request ?? {});
    return savedNew;
  }

  @patch('/news/{id}/publish', {
    summary: 'Validate and post a new',
    responses: publishNewResponse,
  })
  async publish(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @param.path.string('id', {required: true, schema: {format: 'uuid'}})
    id: string,
    @inject(RestBindings.Http.RESPONSE)
    resp: Response,
  ): Promise<void> {
    const newInDb = await this.newRepository.findById(id, {
      include: ['newFileStorages']
    });
    if (newInDb.state === NewState.PUBLISHED) {
      throw new HttpErrors.Conflict('Esta noticia ya ha sido publicada');
    }

    const validation = validateWithSchema(fullNewSchema, newInDb);
    if (!validation.valid) {
      resp.status(422).send(validation.errors);
      return;
    }

    if (newInDb.postDate && newInDb.postDate.getTime() <= new Date().getTime()) {
      resp.status(422).send([{
        field: 'postDate',
        message: 'The date must be after now'
      }]);
      return;
    }

    await this.verifyNew(currentUserProfile, newInDb.id);
    await this.newRepository.updateById(newInDb.id, {
      state: NewState.PUBLISHED
    });
  }

  @patch('/news/{id}', {
    summary: 'Update a new before posting',
    responses: patchNewResponse,
  })
  async update(
    @param.path.string('id', {required: true, schema: {type: 'string', format: 'uuid'}}) id: string,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @requestBody(NewNewRequest(false))
    request: Request,
    @inject(RestBindings.Http.RESPONSE)
    resp: Response,
  ): Promise<void> {
    const newInDb = await this.verifyNew(currentUserProfile, id);
    if (newInDb.state !== NewState.DRAFT) {
      throw new HttpErrors.Conflict('No se puede editar una noticia publicada');
    }

    await parseFormData(request, resp, [
      {name: 'newImage', maxCount: 1},
    ]);
    const {newData} = request.body;
    let parsedNewData: NewModel;

    const transaction = await this.newFileStorageRepository.dataSource.beginTransaction({
      isolationLevel: 'READ COMMITTED'
    });

    if (newData) {
      parsedNewData = JSON.parse(newData);
      if (parsedNewData.content) {
        parsedNewData.content = this.htmlSanitizerService.sanitizeHtml(parsedNewData.content);
      }

      const validation = validateWithSchema(newSchema(false), parsedNewData);
      if (!validation.valid) {
        resp.status(422).send(validation.errors);
        return;
      }

      await this.newRepository.updateById(newInDb.id, _.omit(parsedNewData, 'projectId'), {transaction});
    }

    await this.updateNewFile(newInDb.id, request, resp, 'newImage', 'image', false, transaction);
  }

  @del('/news/{id}', {
    summary: 'Delete a no-posted new',
    responses: deleteNewResponse
  })
  async deleteById(
    @param.path.string('id', {schema: {type: 'string', format: 'uuid'}}) id: string,
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
    @inject(RestBindings.Http.RESPONSE)
    resp: Response,
  ): Promise<void> {
    await this.verifyNew(currentUserProfile, id);
    const newInDB = await this.newRepository.findById(id, {
      include: [{
        relation: 'newFileStorages',
        scope: {
          include: [{
            relation: 'fileStorage'
          }]
        }
      }]
    });
    if (newInDB.postDate && newInDB.postDate <= new Date()) {
      throw new HttpErrors.Conflict('No se puede eliminar una noticia publicada');
    }

    const fileStorages = newInDB.newFileStorages
      ? (newInDB.newFileStorages as NewFileStorageWithRelations[]).map((nf) => nf.fileStorage!)
      : [];

    const transaction = await this.newRepository.dataSource.beginTransaction({
      isolationLevel: 'READ COMMITTED'
    });

    try {
      await this.newRepository.newFileStorages(newInDB.id).delete(undefined, {transaction});
      await this.localStorageService.deleteFiles(fileStorages, transaction);
      await this.newRepository.deleteById(newInDB.id, {transaction});
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      const message = {
        message: 'No fue posible borrar la noticia',
        details: error.message ?? error
      };

      if (PROD_MODE) {
        message.details = '';
      }
      resp.status(500).send(message);
    }
  }

  private async verifyProject(currentUserProfile: UserProfile, projectId?: string) {
    const userId = currentUserProfile[securityId];
    const user = await this.userRepository.findById(userId);

    if (!projectId) {
      if (user.role !== UserRole.SUPER) {
        throw HttpErrors.Forbidden('No cuenta con los permisos para guardar esta noticia')
      } else {
        return;
      }
    }

    let filter: Filter<Project> = {
      where: {id: projectId, deletedAt: {eq: null}} as any,
      include: [{
        relation: 'company',
        scope: {
          where: {userId}
        }
      }]
    };
    if (user.role === UserRole.SUPER) {
      filter = {where: {id: projectId, deletedAt: {eq: null}} as any, include: ['company']}
    }

    const project = (await this.projectRepository.findWithResolver(filter))[0];

    if (!project) {
      throw HttpErrors.NotFound('No se encuentra el proyecto de esta noticia');
    }
    if (project.state === ProjectState.DRAFT || project.state === ProjectState.IN_POST_REQUEST) {
      throw HttpErrors.Conflict('El proyecto no fué publicado, no se pueden publicar noticias aún');
    }

    return project;
  }

  private async verifyNew(currentUserProfile: UserProfile, newId: string) {
    const userId = currentUserProfile[securityId];

    const savedNew = await this.newRepository.findOne({
      where: {id: newId},
      include: ['project']
    });
    if (!savedNew) {
      throw HttpErrors.NotFound('No se encuentra la noticia');
    }

    if (savedNew.projectId) {
      await this.verifyProject(currentUserProfile, savedNew.projectId);
      return savedNew;
    }

    const user = await this.userRepository.findById(userId);
    if (user.role === UserRole.SUPER) {
      return savedNew;
    } else {
      throw HttpErrors.NotFound('No se encuentra la noticia');
    }
  }

  private async updateNewFile(newId: string, request: Request, resp: Response, tag: string, fileType: FileType, mandatory: boolean, transaction: Transaction) {
    const files = request.files as {
      [field: string]: Express.Multer.File[]
    } | undefined

    if (!files?.[tag]) {
      if (mandatory) {
        await transaction.rollback();
        throw HttpErrors.UnprocessableEntity('El archivo es obligatorio');
      }
      await transaction.commit();
      return;
    }

    const fileStorages: FileStorage[] = [];

    try {
      const previousFiles = await this.newFileStorageRepository.find({
        where: {newId, tag},
        include: ['fileStorage']
      });

      const fileStorage = await this.localStorageService.uploadAndRegisterFile(files[tag], fileType);
      fileStorages.push(...fileStorage);

      await this.newFileStorageRepository.createAll(
        fileStorage.map(f => ({
          fileStorageId: f.id,
          newId,
          tag
        })), {transaction});

      await transaction.commit();

      if (previousFiles.length > 0) {
        await this.newFileStorageRepository.deleteAll({
          id: {inq: previousFiles.map(f => f.id)}
        });

        await this.localStorageService.deleteFiles(
          previousFiles.map(file => file.fileStorage!)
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
}
