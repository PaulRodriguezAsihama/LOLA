/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
import {inject} from '@loopback/core';
import {
  AnyObject,
  BelongsToDefinition,
  DataObject,
  DefaultCrudRepository,
  Entity,
  Fields,
  Filter,
  HasManyDefinition,
  HasOneDefinition,
  InclusionFilter,
  Options,
  RelationDefinitionBase,
  RelationType,
  juggler,
  rejectNavigationalPropertiesInData,
} from '@loopback/repository';

function isBelongsToDefinition(rel: RelationDefinitionBase): rel is BelongsToDefinition {
  return rel.type === RelationType.belongsTo;
}

function isHasManyDefinition(rel: RelationDefinitionBase): rel is HasManyDefinition {
  return rel.type === RelationType.hasMany;
}

function isHasOneDefinition(rel: RelationDefinitionBase): rel is HasOneDefinition {
  return rel.type === RelationType.hasOne;
}

export class BaseRepository<T extends Entity, ID, Relations extends object = {}> extends DefaultCrudRepository<
  T,
  ID,
  Relations
> {
  constructor(
    entityClass: typeof Entity & {prototype: T},
    @inject('datasources.pg') dataSource: juggler.DataSource,
  ) {
    super(entityClass, dataSource);
  }

  async entityToData(entity: DataObject<T>, options?: Options): Promise<AnyObject> {
    rejectNavigationalPropertiesInData(this.entityClass, entity);
    return entity;
  }

  // Método find personalizado
  async findWithResolver(filter?: Filter<T>, options?: Options): Promise<(T & Relations)[]> {
    const userLimit = filter?.limit ?? 100;
    const userSkip = filter?.skip ?? 0;
    const batchSize = userLimit * 2;
    const result: (T & Relations)[] = [];
    let totalValidSkipped = 0;
    let totalFetched = 0;

    while (result.length < userLimit) {
      const batchFilter = {...filter, limit: batchSize, skip: totalFetched};
      const batchResult = await super.find(batchFilter, options);

      if (batchResult.length === 0) {
        break;
      }

      totalFetched += batchResult.length;

      if (filter?.include && filter.include.length > 0) {
        await this.resolveInclusions(batchResult as AnyObject[], filter.include, options);
        const filteredBatch = batchResult.filter(entity => this.entityHasAllIncludes(entity, filter.include!));

        for (const entity of filteredBatch) {
          if (totalValidSkipped < userSkip) {
            totalValidSkipped++;
          } else if (result.length < userLimit) {
            result.push(entity);
          } else {
            break;
          }
        }
      } else {
        for (const entity of batchResult) {
          if (totalValidSkipped < userSkip) {
            totalValidSkipped++;
          } else if (result.length < userLimit) {
            result.push(entity);
          } else {
            break;
          }
        }
      }

      if (batchResult.length < batchSize) {
        break;
      }
    }

    return result;
  }

  async originalFind(filter?: Filter<T>, options?: Options): Promise<(T & Relations)[]> {
    return super.find(filter, options);
  }

  async countWithFilter(filter?: Filter<T>, options?: Options): Promise<number> {
    const allEntities = await super.find({...filter, limit: undefined, skip: undefined}, options);
    if (filter?.include && filter.include.length > 0) {
      await this.resolveInclusions(allEntities as AnyObject[], filter.include, options);
      const filteredEntities = allEntities.filter(entity => this.entityHasAllIncludes(entity, filter.include!));
      return filteredEntities.length;
    } else {
      return allEntities.length;
    }
  }

  async findWithCount(filter?: Filter<T>, options?: Options): Promise<{data: (T & Relations)[]; count: number}> {
    const data = await this.findWithResolver(filter, options);
    const count = await this.countWithFilter(filter, options);
    return {data, count};
  }

  protected async resolveInclusions(
    entities: AnyObject[],
    includes: InclusionFilter[],
    options?: Options,
  ): Promise<void> {
    for (const include of includes ?? []) {
      const relationName = typeof include === 'string' ? include : include.relation;
      const relationMeta = this.entityClass.definition.relations[relationName];
      if (!relationMeta) continue;

      const targetRepoGetterName = `${relationName}RepositoryGetter`;
      const targetRepoGetter = (this as AnyObject)[targetRepoGetterName] as () => Promise<
        DefaultCrudRepository<Entity, unknown, AnyObject>
      >;

      if (!targetRepoGetter || typeof targetRepoGetter !== 'function') {
        continue;
      }

      const targetRepo = await targetRepoGetter();

      let foreignKeyField: string | undefined;
      let primaryKeyField: string | undefined;

      if (isBelongsToDefinition(relationMeta)) {
        foreignKeyField = relationMeta.keyTo;
        primaryKeyField = relationMeta.keyFrom;
      } else if (isHasManyDefinition(relationMeta) || isHasOneDefinition(relationMeta)) {
        foreignKeyField = relationMeta.keyFrom;
        primaryKeyField = relationMeta.keyTo;
      } else {
        continue;
      }

      if (!foreignKeyField || !primaryKeyField) {
        continue;
      }

      const primaryKeys = entities.map(entity => entity[primaryKeyField!]).filter((id: any) => id != null);

      if (primaryKeys.length === 0) continue;

      type TargetEntity = typeof targetRepo extends DefaultCrudRepository<infer R, any, any> ? R : Entity;

      const relationFilter: Filter<TargetEntity> = {};

      if (typeof include !== 'string' && include.scope) {
        const {totalLimit, ...scope} = include.scope;
        const {where, fields, include: nestedInclude, limit, skip, offset, order} = scope as Filter<TargetEntity>;

        relationFilter.where = where;
        relationFilter.fields = fields as Fields<TargetEntity>;
        relationFilter.include = nestedInclude;
        relationFilter.limit = limit;
        relationFilter.skip = skip;
        relationFilter.offset = offset;
        relationFilter.order = order;
      }

      relationFilter.where = {
        ...(relationFilter.where ?? {}),
        [foreignKeyField!]: {inq: primaryKeys},
      };

      const relatedEntities = await targetRepo.find(relationFilter, options);

      const relatedEntitiesMap = new Map<any, Entity | Entity[]>();
      for (const relatedEntity of relatedEntities) {
        const key = relatedEntity[foreignKeyField!];
        if (isHasManyDefinition(relationMeta)) {
          const existing = relatedEntitiesMap.get(key) as Entity[] | undefined;
          if (existing) {
            existing.push(relatedEntity);
          } else {
            relatedEntitiesMap.set(key, [relatedEntity]);
          }
        } else {
          relatedEntitiesMap.set(key, relatedEntity);
        }
      }

      for (const entity of entities) {
        const key = entity[primaryKeyField!];
        if (key != null) {
          entity[relationName] = relatedEntitiesMap.get(key);
        }
      }

      if (typeof include !== 'string' && include.scope?.include) {
        const relatedEntitiesArray = Array.from(relatedEntitiesMap.values()).flat();
        if (relatedEntitiesArray.length > 0) {
          await this.resolveNestedInclusions(relatedEntitiesArray as AnyObject[], include.scope.include, options);
        }
      }
    }
  }

  protected async resolveNestedInclusions(
    entities: AnyObject[],
    includes: InclusionFilter[],
    options?: Options,
  ): Promise<void> {
    for (const entity of entities) {
      for (const include of includes) {
        const relationName = typeof include === 'string' ? include : include.relation;
        const related = entity[relationName];
        if (Array.isArray(related)) {
          await this.resolveInclusions(related, [include], options);
        } else if (related) {
          await this.resolveInclusions([related], [include], options);
        }
      }
    }
  }

  protected entityHasAllIncludes(entity: AnyObject, includes: InclusionFilter[]): boolean {
    for (const include of includes) {
      const relationName = typeof include === 'string' ? include : include.relation;
      const related = entity[relationName];

      if (related == null || (Array.isArray(related) && related.length === 0)) {
        return false;
      }

      if (typeof include !== 'string' && include.scope?.include) {
        if (Array.isArray(related)) {
          for (const item of related) {
            if (!this.entityHasAllIncludes(item, include.scope.include)) {
              return false;
            }
          }
        } else {
          if (!this.entityHasAllIncludes(related, include.scope.include)) {
            return false;
          }
        }
      }
    }
    return true;
  }

  async createAllIfNotExists(entities: AnyObject[], idProperty: string): Promise<void> {
    const existingEnitities = await this.findWithResolver({limit: 50000});
    const existingEntityKeys = new Set(existingEnitities.map(fs => fs.getId()));

    const newEntities = entities.filter(fs => !existingEntityKeys.has(fs[idProperty]));
    if (newEntities.length > 0) {
      await this.createAll(newEntities as DataObject<T>[]);
    }
  }
}
