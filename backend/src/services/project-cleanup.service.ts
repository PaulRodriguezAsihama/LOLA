import {inject, BindingScope, injectable} from '@loopback/core';
import {Filter, repository} from '@loopback/repository';
import {HttpErrors} from '@loopback/rest';
import {Project} from '../models';
import {ProjectRepository} from '../repositories';
import {ProjectState, UserRole} from '../enums';
import {SolanaProjectService} from './solana-project.service';
import {LocalStorageService} from './local-storage.service';
import {ProjectService} from './project.service';
import {Paginated} from '../types/general';
import {deleteProjectsById} from '../utils/project-deletion';
import {isValidUUID} from '../utils/validations';

export interface SoftDeleteProjectRequest {
  reason: string;
}

export interface RestoreProjectRequest {
  reason?: string;
}

export interface PermanentDeleteProjectRequest {
  reason: string;
}

@injectable({scope: BindingScope.TRANSIENT})
export class ProjectCleanupService {
  constructor(
    @repository(ProjectRepository)
    private projectRepository: ProjectRepository,
    @inject('services.SolanaProjectService')
    private solanaProjectService: SolanaProjectService,
    @inject('services.LocalStorageService')
    private localStorageService: LocalStorageService,
    @inject('services.ProjectService')
    private projectService: ProjectService,
  ) {}

  async softDelete(projectId: string, userId: string, reason: string): Promise<Project> {
    if (!isValidUUID(projectId)) {
      throw new HttpErrors.BadRequest('Id de proyecto inválido');
    }

    const project = await this.projectRepository.findById(projectId);
    if (!project) {
      throw new HttpErrors.NotFound('No se encuentra el proyecto');
    }

    if (project.deletedAt) {
      throw new HttpErrors.Conflict('El proyecto ya fue marcado para eliminación');
    }

    if (project.state === ProjectState.DRAFT || project.state === ProjectState.IN_POST_REQUEST) {
      throw new HttpErrors.Conflict(
        'Los proyectos en borrador o en solicitud de publicación deben eliminarse directamente, no por soft-delete'
      );
    }

    let onChainSignature: string | undefined;
    try {
      const result = await this.solanaProjectService.updateStatus(
        projectId,
        'closed',
        UserRole.SUPER,
        userId,
      );
      onChainSignature = result as unknown as string;
    } catch (error) {
      console.warn(`[ProjectCleanup] On-chain close failed for ${projectId}:`, error);
    }

    const filesToDelete = await this.projectService.findAllProjectFiles(projectId);

    await this.projectRepository.updateById(projectId, {
      deletedAt: new Date(),
      deletedBy: userId,
      state: ProjectState.CLOSED,
    });

    if (filesToDelete.length > 0) {
      await this.localStorageService.deleteFiles(filesToDelete);
    }

    if (onChainSignature) {
      console.log(`[ProjectCleanup] Project ${projectId} soft-deleted. On-chain tx: ${onChainSignature}, reason: ${reason}`);
    }

    return this.projectRepository.findById(projectId, {
      include: [
        {relation: 'company', scope: {include: [{relation: 'user'}]}},
        {relation: 'campaigns'},
        {relation: 'tokens'},
      ]
    });
  }

  async restore(projectId: string, userId: string, reason?: string): Promise<Project> {
    if (!isValidUUID(projectId)) {
      throw new HttpErrors.BadRequest('Id de proyecto inválido');
    }

    const project = await this.projectRepository.findOne({
      where: {id: projectId, deletedAt: {neq: null}} as any,
    });

    if (!project) {
      throw new HttpErrors.NotFound('No se encuentra un proyecto eliminado con ese id');
    }

    await this.projectRepository.updateById(projectId, {
      deletedAt: undefined,
      deletedBy: undefined,
    });

    console.log(`[ProjectCleanup] Project ${projectId} restored by ${userId}. Reason: ${reason ?? 'Sin motivo'}`);

    return this.projectRepository.findById(projectId, {
      include: [
        {relation: 'company', scope: {include: [{relation: 'user'}]}},
        {relation: 'campaigns'},
        {relation: 'tokens'},
      ]
    });
  }

  async hardDelete(projectId: string, userId: string, reason: string): Promise<void> {
    if (!isValidUUID(projectId)) {
      throw new HttpErrors.BadRequest('Id de proyecto inválido');
    }

    const project = await this.projectRepository.findOne({
      where: {id: projectId, deletedAt: {neq: null}} as any,
    });

    if (!project) {
      throw new HttpErrors.NotFound('No se encuentra un proyecto eliminado para borrado permanente');
    }

    const deletedAt = project.deletedAt ? new Date(project.deletedAt) : new Date();
    const daysSinceDeletion = Math.floor((Date.now() - deletedAt.getTime()) / (1000 * 60 * 60 * 24));

    if (daysSinceDeletion < 90) {
      throw new HttpErrors.Conflict(
        `El proyecto debe estar en soft-delete por al menos 90 días antes de eliminación permanente. ` +
        `Días transcurridos: ${daysSinceDeletion}`
      );
    }

    const filesToDelete = await this.projectService.findAllProjectFiles(projectId);

    const transaction = await this.projectRepository.dataSource.beginTransaction({
      isolationLevel: 'READ COMMITTED'
    });

    try {
      await deleteProjectsById(this.projectRepository.dataSource, [projectId], transaction);
      if (filesToDelete.length > 0) {
        await this.localStorageService.deleteFiles(filesToDelete, transaction);
      }
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      console.error(`[ProjectCleanup] Hard delete failed for project ${projectId}:`, error);
      throw new HttpErrors.InternalServerError('No fue posible eliminar el proyecto permanentemente');
    }
  }

  async findArchived(filter?: Filter<Project>): Promise<Paginated<Project>> {
    filter = filter ?? {};
    filter.where = {
      ...filter.where,
      deletedAt: {neq: null},
    } as any;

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
    };

    const projectsWithNews = await this.projectRepository.find(addNewFilter);
    for (const project of projectsWithNews) {
      await this.projectService.replaceDataByContract(project);
    }

    return {
      data: projectsWithNews,
      count: projects.count,
      pageSize: filter.limit,
    };
  }
}
