import {EmailMessage} from './email.service';
import {UserService} from '@loopback/authentication';
import {TokenServiceBindings} from '@loopback/authentication-jwt';
import {inject} from '@loopback/core';
import {repository} from '@loopback/repository';
import {HttpErrors} from '@loopback/rest';
import {securityId, UserProfile} from '@loopback/security';
import {compare} from 'bcryptjs';
import {promisify} from 'util';
import {UserRole} from '../enums';
import {ColorPalette, UserCredential} from '../models';
import {User} from '../models/user.model';
import {ProjectRepository, UserRepository} from '../repositories';
import {FRONTEND_DOMAIN} from '../utils/others';
const jwt = require('jsonwebtoken');

const signAsync = promisify(jwt.sign);
const verifyAsync = promisify(jwt.verify);

export type Credentials = {
  email: string;
  password: string;
};
export type CustomUser = Omit<User, 'userCredentials'> & {
  userCredentials: UserCredential;
};

export class CustomUserService implements UserService<CustomUser, Credentials> {
  private senderEmail = process.env.SENDER_EMAIL ?? 'noreply@cattle.local';

  constructor(
    @repository(UserRepository)
    public userRepository: UserRepository,
    @repository(ProjectRepository)
    public projectRepository: ProjectRepository,
    @inject(TokenServiceBindings.TOKEN_SECRET)
    private jwtSecret: string,
    @inject(TokenServiceBindings.TOKEN_EXPIRES_IN)
    private jwtExpiresIn: string,
  ) { }

  async verifyCredentials(credentialsGiven: Credentials): Promise<CustomUser> {
    const invalidCredentialsError = 'Invalid email or password.';

    const foundUser = await this.userRepository.findOne({
      where: {email: credentialsGiven.email},
    });
    if (!foundUser) {
      throw new HttpErrors.Unauthorized(invalidCredentialsError);
    }

    const arrayCredentialsFound = await this.userRepository.findCredentials(foundUser.id);
    if (!arrayCredentialsFound || arrayCredentialsFound.length === 0) {
      throw new HttpErrors.Unauthorized(invalidCredentialsError);
    }

    let credentialMatch = null;
    for (const credential of arrayCredentialsFound) {
      // Guard against rows without a stored hash (e.g. OAuth-only accounts),
      // which would otherwise blow up bcrypt with a 500.
      if (!credential.password || !credentialsGiven.password) {
        continue;
      }
      const passwordsMatch = await compare(credentialsGiven.password, credential.password);
      if (passwordsMatch) {
        credentialMatch = credential;
        break;
      }
    }

    if (credentialMatch === null) {
      throw new HttpErrors.Unauthorized(invalidCredentialsError);
    }

    if (credentialMatch.active === false) {
      throw new HttpErrors.Forbidden('Obsolete password');
    }

    return {...foundUser, userCredentials: credentialMatch} as unknown as CustomUser;
  }

  convertToUserProfile(user: CustomUser): UserProfile {
    return {
      [securityId]: user.id,
      id: user.id,
      name: user.name,
      role: user.role,
      email: user.email,
      type: user.role,
    };
  }

  async tokenUserId(id: string, expires: number): Promise<string> {
    if (expires < 0) {
      throw new Error('Expiration time must be greater than or equal 0');
    }

    const token = await signAsync({userId: id}, this.jwtSecret, {
      expiresIn: expires,
    });
    return token;
  }

  private async getEmailColorsFromProject(projectId?: string) {
    let colorPalette: ColorPalette | undefined = undefined;
    if (projectId) {
      const project = await this.projectRepository.findOne({
        where: {id: projectId, deletedAt: {eq: null}} as any,
        include: ['colorPalette']
      });
      if (project) {
        colorPalette = project.colorPalette;
      }
    }

    return colorPalette;
  }

  async buildEmailToVerify(user: User, projectId?: string): Promise<EmailMessage> {
    if (!FRONTEND_DOMAIN) {
      throw new Error('Front-end domain not set');
    }

    const colorPalette = await this.getEmailColorsFromProject(projectId);
    const token = await this.tokenUserId(user.id, 86400);
    const link = `${FRONTEND_DOMAIN}/validate/${token}?userId=${user.id.toString()}`;
    const body = `
        <p class="sm-leading-32" style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; margin: 0; margin-bottom: 16px; font-size: 24px; font-weight: 600; color: #263238;">
          Thanks for signing up! 👋
        </p>
        <p style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; margin: 0; margin-bottom: 24px;">
          Please verify your email address by clicking the below button.
        </p>
        <table cellpadding="0" cellspacing="0" role="presentation" style="display: inline-block;">
          <tr class=>
            <td class="btn-grad">
              <a href="${link}" class="button-link">
                <span style="display: inline-block; vertical-align: middle;">Verify Email Now</span>
                →
              </a>
            </td>
          </tr>
        </table>
      `;
    return {
      to: user.email,
      subject: 'Verify your email',
      html: this.htmlIntoTemplate(body, colorPalette),
    };
  }

  async passiveActiveVerifyNotification(user: User, active: boolean): Promise<EmailMessage> {
    if (!FRONTEND_DOMAIN) {
      throw new Error('Front-end domain not set');
    }

    let subject = active ? 'Verificación exitosa' : 'Solicitud de verificación enviada';
    let mainMessage = active
      ? '<p>Hemos <b>VERIFICADO</b> su cuenta. Ahora puede ingresar y realizar sus inversiones<p>'
      : '<p>Hemos recibido su solicitud de verificación. La revisaremos y le enviaremos un correo electrónico para comunicarle nuestra decisión';
    let enter = 'Ingrese ahora';

    if (user.role === UserRole.USER) {
      subject = active ? 'Verification successful' : 'Verification request sent';
      mainMessage = active ? 'We have <b>VERIFIED</b> your account. Now login again and you can make your investments'
        : 'We have received your verification request. We will review and send you an email to inform you of our decision';
      enter = 'Enter now';
    }

    const body = `
      <p class="sm-leading-32" style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; margin: 0; margin-bottom: 16px; font-size: 24px; font-weight: 600; color: #263238;">
        ${subject}
      </p>
      <p style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; margin: 0; margin-bottom: 24px;">
        ${mainMessage}
      </p>
      ${active && `
        <table cellpadding="0" cellspacing="0" role="presentation" style="display: inline-block;">
          <tr>
            <td class="btn-grad">
              <a href="${FRONTEND_DOMAIN}" class="button-link">
                <span style="display: inline-block; vertical-align: middle;">${enter}</span>
                →
              </a>
            </td>
          </tr>
        </table>
      `}
    `;
    return {
      to: user.email,
      subject,
      html: this.htmlIntoTemplate(body, undefined, user.role !== UserRole.USER),
    };
  }

  async emailToReset(user: User, projectId?: string): Promise<EmailMessage> {
    if (!FRONTEND_DOMAIN) {
      throw new Error('Front-end domain not set');
    }

    const colorPalette = await this.getEmailColorsFromProject(projectId);
    const token = await this.tokenUserId(user.id, 3600);
    const link = `${FRONTEND_DOMAIN}/reset-password/${token}`;
    let body = `
      <p class="sm-leading-32" style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; margin: 0; margin-bottom: 16px; font-size: 24px; font-weight: 600; color: #263238;">
        Necesitas cambiar tu contraseña?
      </p>
      <p style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; margin: 0; margin-bottom: 24px;">
        Por favor haga click en el botón de abajo y registre su nueva contraseña.
      </p>
      <table cellpadding="0" cellspacing="0" role="presentation" style="display: inline-block;">
        <tr>
          <td class="btn-grad">
            <a href="${link}" class="button-link">
              <span style="display: inline-block; vertical-align: middle;">Cambiar Contraseña</span>
              →
            </a>
          </td>
        </tr>
      </table>
    `;

    if (user.role === UserRole.USER) {
      body = `
        <p class="sm-leading-32" style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; margin: 0; margin-bottom: 16px; font-size: 24px; font-weight: 600; color: #263238;">
          Do you need a password reset?
        </p>
        <p style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; margin: 0; margin-bottom: 24px;">
          Please confirm your password reset request by clicking the below button and registering your new password.
        </p>
        <table cellpadding="0" cellspacing="0" role="presentation" style="display: inline-block;">
          <tr>
            <td class="btn-grad">
              <a href="${link}" class="button-link">
                <span style="display: inline-block; vertical-align: middle;">Reset Password Now</span>
                →
              </a>
            </td>
          </tr>
        </table>
      `;
    }
    return {
      to: user.email,
      subject: user.role !== UserRole.USER ? 'Cambio de contraseña' : 'Reset password',
      html: this.htmlIntoTemplate(body, colorPalette, user.role !== UserRole.USER),
    };
  }

  async emailForRejection(user: User, comment: string): Promise<EmailMessage> {
    if (!FRONTEND_DOMAIN) {
      throw new Error('Front-end domain not set');
    }

    const body = `
      <p class="sm-leading-32" style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; margin: 0; margin-bottom: 16px; font-size: 24px; font-weight: 600; color: #263238;">
        Verification rejected
      </p>
      <p style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; margin: 0; margin-bottom: 24px;">
        ${comment ?? 'Your verification was rejected, please review your details and try again'}
      </p>
      <table cellpadding="0" cellspacing="0" role="presentation" style="display: inline-block;">
        <tr>
          <td class="btn-grad">
            <a href="${FRONTEND_DOMAIN}" class="button-link">
              <span style="display: inline-block; vertical-align: middle;">Try again</span>
              →
            </a>
          </td>
        </tr>
      </table>
    `;

    return {
      to: user.email,
      subject: 'Verification rejected',
      html: this.htmlIntoTemplate(body),
    };
  }

  async tokenUserVerify(token: string): Promise<UserCredential> {
    try {
      const data: UserCredential = await verifyAsync(token, this.jwtSecret);
      return data;
    } catch (error) {
      throw HttpErrors.Unauthorized('Invalid token or expired');
    }
  }

  htmlIntoTemplate(body: string, colorPalette?: ColorPalette, spanish = false): string {
    const backgroundColor = colorPalette
      ? `background-image: linear-gradient(to right, ${colorPalette.quaternary} 0%, ${colorPalette.primary} 100%)`
      : 'background-image: linear-gradient(to right, #16a3fe 0%, #23c99d 100%);';

    const buttonColor = colorPalette
      ? `background-image: linear-gradient(to right, ${colorPalette.quaternary} 0%, ${colorPalette.primary} 100%)`
      : 'background-image: linear-gradient(to right, #16a3fe 0%, #23c99d 100%);';

    return `
    <!DOCTYPE html>
    <html lang="en" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
    <head>
      <meta charset="utf-8">
      <meta name="x-apple-disable-message-reformatting">
      <meta http-equiv="x-ua-compatible" content="ie=edge">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <meta name="format-detection" content="telephone=no, date=no, address=no, email=no">
      <!--[if mso]>
        <xml><o:officedocumentsettings><o:pixelsperinch>96</o:pixelsperinch></o:officedocumentsettings></xml>
      <![endif]-->
        <link href="https://fonts.googleapis.com/css?family=Montserrat:ital,wght@0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,200;1,300;1,400;1,500;1,600;1,700" rel="stylesheet" media="screen">
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&icon_names=arrow_forward" />
        <style>
    .hover-underline:hover {
      text-decoration: underline !important;
    }
    @media (max-width: 600px) {
      .sm-w-full {
        width: 100% !important;
      }
      .sm-px-24 {
        padding-left: 24px !important;
        padding-right: 24px !important;
      }
      .sm-py-32 {
        padding-top: 32px !important;
        padding-bottom: 32px !important;
      }
      .sm-leading-32 {
        line-height: 32px !important;
      }
    }

    .btn-grad {
      border-radius: 4px;
      ${buttonColor}
    }

    .button-link {
      font-family: 'Montserrat', sans-serif;
      mso-line-height-rule: exactly;
      display: inline-block;
      align-items: center;
      padding-left: 24px;
      padding-right: 24px;
      padding-top: 16px;
      padding-bottom: 16px;
      font-size: 16px;
      font-weight: 600;
      line-height: 1;
      color: #ffffff !important;
      text-decoration: none;
      vertical-align: middle;
    }

    .header-image {
      padding: 30px;
      border-radius: 20px 20px 0 0;
      ${backgroundColor}
    }

    .footer {
      color: white;
      border-radius: 0px 0px 20px 20px;
      mso-line-height-rule: exactly;
      font-family: Montserrat, -apple-system, 'Segoe UI', sans-serif;
      font-size: 14px;
      ${backgroundColor}
    }
    </style>
    </head>
    <body style="margin: 0; width: 100%; padding: 0; word-break: break-word; -webkit-font-smoothing: antialiased; background-color: #eceff1;">
        <div style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; display: none;">Default email preheader</div>
      <div role="article" aria-roledescription="email" aria-label="Default email title" lang="en" style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly;">
        <table style="width: 100%; font-family: Montserrat, -apple-system, 'Segoe UI', sans-serif;" cellpadding="0" cellspacing="0" role="presentation">
          <tr>
            <td align="center" style="mso-line-height-rule: exactly; background-color: #eceff1; font-family: Montserrat, -apple-system, 'Segoe UI', sans-serif;">
              <table class="sm-w-full" style="width: 600px;" cellpadding="0" cellspacing="0" role="presentation">
                <tr>
      <td class="sm-py-32 sm-px-24" style="mso-line-height-rule: exactly; padding-top: 48px; text-align: center; font-family: Montserrat, -apple-system, 'Segoe UI', sans-serif;">
         <div class="header-image">
          CattleToken
        </div>
      </td>
    </tr>
      <tr>
        <td align="center" class="sm-px-24" style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly;">
          <table style="width: 100%;" cellpadding="0" cellspacing="0" role="presentation">
            <tr>
              <td class="sm-px-24" style="mso-line-height-rule: exactly; border-radius: 4px; background-color: #ffffff; padding: 48px; text-align: center; font-family: Montserrat, -apple-system, 'Segoe UI', sans-serif; font-size: 16px; line-height: 24px; color: #626262;">
                ${body}
                <table style="width: 100%;" cellpadding="0" cellspacing="0" role="presentation">
                  <tr>
                    <td style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; padding-top: 32px; padding-bottom: 32px;">
                      <div style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; height: 1px; background-color: #eceff1; line-height: 1px;">&zwnj;</div>
                    </td>
                  </tr>
                </table>
                <p style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; margin: 0; margin-bottom: 16px;">
                  ${spanish
        ? `¿No está seguro del por qué recibe este correo?, Por favor
                      <a href="mailto:${process.env.SUPPORT_EMAIL ?? process.env.SENDER_EMAIL}" class="hover-underline" style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; color: #7367f0; text-decoration: none;">háganoslo saber</a>.`
        : `Not sure why you received this email? Please
                      <a href="mailto:${process.env.SUPPORT_EMAIL ?? process.env.SENDER_EMAIL}" class="hover-underline" style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; color: #7367f0; text-decoration: none;">let us know</a>.`
      }
                </p>
                ${spanish
        ? `<p style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; margin: 0; margin-bottom: 16px;">Gracias, <br>El equipo de CattleToken</p>`
        : `<p style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; margin: 0; margin-bottom: 16px;">Thanks, <br>The CattleToken Team</p>`
      }
              </td>
            </tr>
            <tr>
              <td class="footer">
                <p align="center" style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; cursor: default;">
                  ${process.env.FACEBOOK ?
        `<a href="${process.env.FACEBOOK}" style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; color: #263238; text-decoration: none;">Facebook</a>`
        : ''
      }
                  ${process.env.TWITTER ?
        `<a href="${process.env.TWITTER}" style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; color: #263238; text-decoration: none;">Twitter</a>`
        : ''
      }
                  ${process.env.INSTAGRAM ?
        `<a href="${process.env.INSTAGRAM}" style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; color: #263238; text-decoration: none;">Instagram</a>`
        : ''
      }
                </p>
                <p style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; color: white; text-align: center;">
                  ${process.env.TERMS_OF_USE ?
        (spanish
          ? `
                      El uso de nuestro servicio está sujeto a nuestros
                      <a href="${process.env.TERMS_OF_USE}" class="hover-underline" style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; color: white; font-weight: bold; text-decoration: none;">Términos y condiciones</a>.
                    `
          : `
                      Use of our service and website is subject to our
                      <a href="${process.env.TERMS_OF_USE}" class="hover-underline" style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; color: white; font-weight: bold; text-decoration: none;">Terms of Use</a>.
                    `
        )
        : ''}
                </p>
              </td>
            </tr>
            <tr>
              <td style="font-family: 'Montserrat', sans-serif; mso-line-height-rule: exactly; height: 16px;"></td>
            </tr>
                      </table>
                    </td>
                  </tr>
              </table>
            </td>
          </tr>
        </table>
      </div>
    </body>
    </html>
    `;
  }
}
