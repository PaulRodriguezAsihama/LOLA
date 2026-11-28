import {BindingScope, Provider, ValueOrPromise, inject, injectable} from '@loopback/core';
import {Middleware, MiddlewareContext, RestMiddlewareGroups, asMiddleware} from '@loopback/rest';
import {TokenServiceBindings} from '@loopback/authentication-jwt';
import {CustomJwtService} from '../services';

@injectable(
  asMiddleware({
    group: RestMiddlewareGroups.SEND_RESPONSE,
    downstreamGroups: [RestMiddlewareGroups.AUTHENTICATION]
  }),
  {scope: BindingScope.TRANSIENT},
)
export class JwtSessionMiddlewareProvider implements Provider<Middleware> {
  constructor(
    @inject(TokenServiceBindings.TOKEN_SERVICE)
    private customJwtService: CustomJwtService,
  ) { }

  value(): Middleware {
    return async (ctx: MiddlewareContext, next: () => ValueOrPromise<unknown>) => {
      const {request, response} = ctx;
      const oldToken = request.header('Authorization');

      if (!oldToken) {
        return next();
      }

      try {
        const profile = await this.customJwtService.verifyToken(oldToken.replace('Bearer ', ''));
        const newToken = await this.customJwtService.generateToken(profile);
        response.setHeader('X-New-Token', newToken);
      } catch (error) {
        return next();
      }

      return next();
    };
  }
}
