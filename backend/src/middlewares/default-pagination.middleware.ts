import {BindingScope, Provider, ValueOrPromise, injectable} from '@loopback/core';
import {Filter} from '@loopback/repository';
import {Middleware, MiddlewareContext, RestMiddlewareGroups, asMiddleware} from '@loopback/rest';

@injectable(
  asMiddleware({
    group: 'default-pagination',
    upstreamGroups: RestMiddlewareGroups.FIND_ROUTE,
    downstreamGroups: RestMiddlewareGroups.PARSE_PARAMS,
  }),
  {scope: BindingScope.TRANSIENT},
)
export class DefaultPaginationMiddlewareProvider implements Provider<Middleware> {
  value(): Middleware {
    return async (ctx: MiddlewareContext, next: () => ValueOrPromise<unknown>) => {
      const {request} = ctx;
      const DEFAULT_LIMIT = 10;
      if (request.method === 'GET') {
        const query = request.query;
        if (query.filter) {
          const filter: Filter = JSON.parse(query.filter as string);
          if (filter.limit === undefined) {
            filter.limit = DEFAULT_LIMIT;
          }
          query.filter = JSON.stringify(filter);
        } else {
          query.filter = JSON.stringify({limit: DEFAULT_LIMIT});
        }
      }
      return next();
    };
  }
}
