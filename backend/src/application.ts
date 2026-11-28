import {AuthenticationComponent} from '@loopback/authentication';
import {JWTAuthenticationComponent, TokenServiceBindings, UserServiceBindings} from '@loopback/authentication-jwt';
import {AuthorizationComponent, AuthorizationDecision, AuthorizationOptions, AuthorizationTags} from '@loopback/authorization';
import {BootMixin} from '@loopback/boot';
import {ApplicationConfig} from '@loopback/core';
import {RepositoryMixin} from '@loopback/repository';
import {AjvKeyword, RestApplication, RestBindings, RestTags} from '@loopback/rest';
import {
  RestExplorerBindings,
  RestExplorerComponent,
} from '@loopback/rest-explorer';
import {ServiceMixin} from '@loopback/service-proxy';
import moment, {DurationInputArg1, DurationInputArg2} from 'moment';
import path from 'path';
import {MyAuthorizationProvider} from './authorization';
import {DefaultPaginationMiddlewareProvider} from './middlewares/default-pagination.middleware';
import {JwtSessionMiddlewareProvider} from './middlewares/jwt-session.middleware';
import {UserCredentialRepository, UserRepository} from './repositories';
import {MySequence} from './sequence';
import {CampaignTemplateService, HtmlSanitizerService, PlatformRegistryService, PolicyRegistryService, ProjectService, EmailService, SolanaCampaignService, SolanaCampaignLaunchService, SolanaCollateralService, SolanaIndexerSyncService, SolanaInvestmentService, SolanaPdaService, SolanaProjectService, SolanaTxService} from './services';
import {CustomJwtService} from './services/custom-jwt.service';
import {CustomUserService} from './services/custom-user.service';
import {TOKEN_EXPIRES_IN, TOKEN_SECRET} from './utils/others';
import {SolanaAnchorClientService} from './solana/anchor-client.service';
import {SolanaPublishService} from './services/solana-publish.service';
import {SolanaMintService} from './services/solana-mint.service';
import idl from './solana/cattle_platform.idl.json';

export {ApplicationConfig};

export class CattleTokenApplication extends BootMixin(
  ServiceMixin(RepositoryMixin(RestApplication)),
) {
  constructor(options: ApplicationConfig = {}) {
    super(options);

    // Set up the custom sequence
    this.sequence(MySequence);
    this.middleware(DefaultPaginationMiddlewareProvider);
    this.middleware(JwtSessionMiddlewareProvider);

    // Set up default home page
    this.static('/', path.join(__dirname, '../public'));

    // Customize @loopback/rest-explorer configuration here
    this.configure(RestExplorerBindings.COMPONENT).to({
      path: '/explorer',
    });
    this.component(RestExplorerComponent);

    this.projectRoot = __dirname;
    // Customize @loopback/boot Booter Conventions here
    this.bootOptions = {
      controllers: {
        // Customize ControllerBooter Conventions here
        dirs: ['controllers'],
        extensions: ['.controller.js'],
        nested: true,
      },
    };

    // ------ AUTHORIZATION
    const optionsA: AuthorizationOptions = {
      precedence: AuthorizationDecision.DENY,
      defaultDecision: AuthorizationDecision.DENY,
    };
    const binding = this.component(AuthorizationComponent);
    this.configure(binding.key).to(optionsA);
    this.bind('authorizationProviders.my-authorizer-provider')
      .toProvider(MyAuthorizationProvider)
      .tag(AuthorizationTags.AUTHORIZER);

    // ------ ADD SNIPPET AT THE BOTTOM ---------
    this.component(AuthenticationComponent);
    this.component(JWTAuthenticationComponent);
    // ------------- END OF SNIPPET -------------
    this.bind(UserServiceBindings.USER_SERVICE).toClass(CustomUserService);
    // Bind user and credentials repository
    this.bind(UserServiceBindings.USER_REPOSITORY).toClass(UserRepository);
    this.bind(UserServiceBindings.USER_CREDENTIALS_REPOSITORY).toClass(UserCredentialRepository);
    this.bind(TokenServiceBindings.TOKEN_SECRET).to(TOKEN_SECRET);
    // for jwt access token expiration
    this.bind(TokenServiceBindings.TOKEN_EXPIRES_IN).to(TOKEN_EXPIRES_IN);
    this.bind(TokenServiceBindings.TOKEN_SERVICE).toClass(CustomJwtService);

    //Set request max size
    this.bind(RestBindings.REQUEST_BODY_PARSER_OPTIONS).to({
      limit: '30mb'
    });

    //Add date validation keyword
    this.bind<AjvKeyword>('ajv.keywords.beforeDate')
      .to({
        keyword: 'beforeDate',
        type: 'string',
        validate: (before: {time: DurationInputArg1, period: DurationInputArg2}, data: string) => {
          return moment(data).isSameOrBefore(moment().add(before.time, before.period))
        },
        error: {
          message: 'Date must be before than specified',
        },
      })
      .tag(RestTags.AJV_KEYWORD);

    this.service(EmailService);
    this.service(HtmlSanitizerService);
    this.service(PlatformRegistryService);
    this.service(PolicyRegistryService);
    this.service(CampaignTemplateService);
    this.service(SolanaProjectService);
    this.service(SolanaCampaignService);
    this.service(SolanaCampaignLaunchService);
    this.service(SolanaCollateralService);
    this.service(SolanaInvestmentService);
    this.service(ProjectService);
    this.service(SolanaPdaService);
    this.service(SolanaTxService);
    this.service(SolanaIndexerSyncService);
    this.service(SolanaPublishService);
    this.service(SolanaMintService);

    // ── SolanaAnchorClientService singleton ───────────────────────
    // Lazily instantiated. The IDL is bundled at compile time.
    // Env vars: SOLANA_RPC_URL, SOLANA_AUTHORITY_SECRET_KEY.
    const rpcUrl = process.env.SOLANA_RPC_URL ?? 'https://api.devnet.solana.com';
    const secretKey = process.env.SOLANA_AUTHORITY_SECRET_KEY;
    if (secretKey) {
      SolanaAnchorClientService.load(
        {rpcUrl, authoritySecretKeyBase58: secretKey},
        idl,
      ).then(client => {
        this.bind('services.SolanaAnchorClientService').to(client);
        console.log('✓ SolanaAnchorClientService bound to context');
      }).catch(err => {
        console.error('✗ Failed to init SolanaAnchorClientService:', err.message);
      });
    } else {
      console.warn('⚠ SOLANA_AUTHORITY_SECRET_KEY not set — Solana client not available');
    }
  }
}
