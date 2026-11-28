import {inject} from '@loopback/core';
import {HttpErrors, get, param, response, RestBindings} from '@loopback/rest';
import {SecurityBindings, UserProfile, securityId} from '@loopback/security';
import {OAuth2Client} from 'google-auth-library';
import {TokenServiceBindings, UserServiceBindings} from '@loopback/authentication-jwt';
import {CustomJwtService} from '../services/custom-jwt.service';
import {CustomUser, CustomUserService} from '../services/custom-user.service';
import {UserRepository, UserCredentialRepository} from '../repositories';
import {UserRole} from '../enums';
import {User, UserCredential} from '../models';
import {repository} from '@loopback/repository';
import {FRONTEND_DOMAIN, BACKEND_URL} from '../utils/others';
import {Response} from 'express';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI ?? `${BACKEND_URL}/auth/google/callback`;

if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
  console.warn('⚠ GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET not set — Google OAuth disabled');
}

const oAuth2Client = new OAuth2Client(
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_REDIRECT_URI,
);

const SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
];

export class AuthController {
  constructor(
    @inject(TokenServiceBindings.TOKEN_SERVICE) public jwtService: CustomJwtService,
    @inject(UserServiceBindings.USER_SERVICE) public userService: CustomUserService,
    @repository(UserRepository) protected userRepository: UserRepository,
    @repository(UserCredentialRepository) protected userCredentialRepository: UserCredentialRepository,
  ) { }

  @get('/auth/google', {
    summary: 'Redirect to Google OAuth consent screen',
    responses: {
      '302': {description: 'Redirect to Google OAuth'},
    },
  })
  googleAuth(
    @param.query.string('state') state: string,
    @inject(RestBindings.Http.RESPONSE) res: Response,
  ): void {
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
      throw new HttpErrors.ServiceUnavailable('Google OAuth not configured');
    }
    const authorizeUrl = oAuth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: SCOPES,
      prompt: 'consent',
      state,
    });
    res.redirect(authorizeUrl);
  }

  @get('/auth/google/callback', {
    summary: 'Google OAuth callback - exchange code for tokens and login',
    responses: {
      '302': {description: 'Redirect to frontend with token'},
      '400': {description: 'Invalid code or authentication failed'},
    },
  })
  async googleCallback(
    @param.query.string('code') code: string,
    @param.query.string('state') state: string,
    @inject(RestBindings.Http.RESPONSE) res: Response,
  ): Promise<void> {
    if (!code) {
      throw new HttpErrors.BadRequest('Missing authorization code');
    }

    try {
      const {tokens} = await oAuth2Client.getToken(code);
      const idToken = tokens.id_token;
      if (!idToken) {
        throw new HttpErrors.BadRequest('No ID token received from Google');
      }

      const ticket = await oAuth2Client.verifyIdToken({
        idToken,
        audience: GOOGLE_CLIENT_ID,
      });
      const payload = ticket.getPayload();
      if (!payload || !payload.email) {
        throw new HttpErrors.BadRequest('Invalid Google ID token');
      }

      if (payload.aud !== GOOGLE_CLIENT_ID) {
        throw new HttpErrors.BadRequest('Token audience mismatch');
      }
      if (payload.iss !== 'accounts.google.com' && payload.iss !== 'https://accounts.google.com') {
        throw new HttpErrors.BadRequest('Invalid token issuer');
      }

      const email = payload.email.toLowerCase();
      const givenName = payload.given_name ?? '';
      const familyName = payload.family_name ?? '';
      const emailVerified = payload.email_verified ?? false;

      const existingUser = await this.userRepository.findOne({where: {email}});

      if (!existingUser) {
        const bcrypt = await import('bcryptjs');
        const tempPassword = await this.generateTempPassword();
        const hashedPassword = await bcrypt.hash(tempPassword, await bcrypt.genSalt());

        const newUser = await this.userRepository.create({
          email,
          name: givenName,
          lastName: familyName,
          role: UserRole.USER,
          emailVerified: emailVerified,
        } as Partial<User>);

        const credential = await this.userCredentialRepository.create({
          userId: newUser.id,
          password: hashedPassword,
          active: true,
          isGoogleLogin: true,
        });

        const userProfile = this.userService.convertToUserProfile({
          ...newUser,
          userCredentials: credential,
        } as unknown as CustomUser);
        const token = await this.jwtService.generateToken(userProfile);

        const frontendUrl = `${FRONTEND_DOMAIN}/auth/callback?token=${encodeURIComponent(token)}&state=${encodeURIComponent(state)}`;
        res.redirect(frontendUrl);
        return;
      }

      if (!existingUser.emailVerified && emailVerified) {
        existingUser.emailVerified = true;
        await this.userRepository.updateById(existingUser.id, {emailVerified: true});
      }

      const credentials = await this.userRepository.findCredentials(existingUser.id);
      const activeCredential = credentials?.find(c => c.active);
      const userProfile = this.userService.convertToUserProfile({
        ...existingUser,
        userCredentials: activeCredential ?? {password: '', active: true, isGoogleLogin: true} as UserCredential,
      } as unknown as CustomUser);
      const token = await this.jwtService.generateToken(userProfile);

      const frontendUrl = `${FRONTEND_DOMAIN}/auth/callback?token=${encodeURIComponent(token)}&state=${encodeURIComponent(state)}`;
      res.redirect(frontendUrl);
    } catch (error: any) {
      console.error('Google OAuth callback error:', error);
      const errorUrl = `${FRONTEND_DOMAIN}/auth/error?error=${encodeURIComponent(error.message ?? 'Authentication failed')}&state=${encodeURIComponent(state)}`;
      res.redirect(errorUrl);
    }
  }

  private async generateTempPassword(): Promise<string> {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 16; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  }
}