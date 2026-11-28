import {AuthorizationContext, AuthorizationDecision, AuthorizationMetadata, Authorizer} from '@loopback/authorization';
import {Provider} from '@loopback/core';
import {HttpErrors} from '@loopback/rest';

export class MyAuthorizationProvider implements Provider<Authorizer> {
  constructor() {}

  value(): Authorizer {
    return this.authorize.bind(this);
  }

  async authorize(
    authorizationCtx: AuthorizationContext,
    metadata: AuthorizationMetadata,
  ): Promise<AuthorizationDecision> {
    const clientRole = authorizationCtx.principals[0].role;
    const allowedRoles = metadata.allowedRoles;
    if (!allowedRoles) {
      return AuthorizationDecision.ALLOW;
    }
    if (!allowedRoles.includes(clientRole)) {
      throw new HttpErrors.Forbidden('Access denied');
    }
    return AuthorizationDecision.ALLOW;
  }
}
