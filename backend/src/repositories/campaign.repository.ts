import {Getter, inject} from '@loopback/core';
import {BelongsToAccessor, HasManyRepositoryFactory, repository} from '@loopback/repository';
import {PgDataSource} from '../datasources';
import {Campaign, CampaignFileStorage, CampaignRelations, Milestone, Payment, PeriodicPayment, Project} from '../models';
import {BaseRepository} from '../utils/base.repository';
import {CampaignFileStorageRepository} from './campaign-file-storage.repository';
import {MilestoneRepository} from './milestone.repository';
import {PaymentRepository} from './payment.repository';
import {PeriodicPaymentRepository} from './periodic-payment.repository';
import {ProjectRepository} from './project.repository';

export class CampaignRepository extends BaseRepository<
  Campaign,
  typeof Campaign.prototype.id,
  CampaignRelations
> {

  public readonly project: BelongsToAccessor<Project, typeof Campaign.prototype.id>;

  public readonly milestones: HasManyRepositoryFactory<Milestone, typeof Campaign.prototype.id>;

  public readonly payments: HasManyRepositoryFactory<Payment, typeof Campaign.prototype.id>;

  public readonly periodicPayments: HasManyRepositoryFactory<PeriodicPayment, typeof Campaign.prototype.id>;

  public readonly campaignFileStorages: HasManyRepositoryFactory<CampaignFileStorage, typeof Campaign.prototype.id>;

  constructor(
    @inject('datasources.pg') dataSource: PgDataSource, @repository.getter('ProjectRepository') protected projectRepositoryGetter: Getter<ProjectRepository>, @repository.getter('MilestoneRepository') protected milestoneRepositoryGetter: Getter<MilestoneRepository>, @repository.getter('PaymentRepository') protected paymentRepositoryGetter: Getter<PaymentRepository>, @repository.getter('PeriodicPaymentRepository') protected periodicPaymentRepositoryGetter: Getter<PeriodicPaymentRepository>, @repository.getter('CampaignFileStorageRepository') protected campaignFileStorageRepositoryGetter: Getter<CampaignFileStorageRepository>,
  ) {
    super(Campaign, dataSource);
    this.campaignFileStorages = this.createHasManyRepositoryFactoryFor('campaignFileStorages', campaignFileStorageRepositoryGetter,);
    this.registerInclusionResolver('campaignFileStorages', this.campaignFileStorages.inclusionResolver);
    this.periodicPayments = this.createHasManyRepositoryFactoryFor('periodicPayments', periodicPaymentRepositoryGetter,);
    this.registerInclusionResolver('periodicPayments', this.periodicPayments.inclusionResolver);
    this.payments = this.createHasManyRepositoryFactoryFor('payments', paymentRepositoryGetter,);
    this.registerInclusionResolver('payments', this.payments.inclusionResolver);
    this.milestones = this.createHasManyRepositoryFactoryFor('milestones', milestoneRepositoryGetter,);
    this.registerInclusionResolver('milestones', this.milestones.inclusionResolver);
    this.project = this.createBelongsToAccessorFor('project', projectRepositoryGetter,);
    this.registerInclusionResolver('project', this.project.inclusionResolver);
  }
}
