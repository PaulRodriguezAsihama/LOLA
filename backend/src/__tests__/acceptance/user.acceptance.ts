import {Client, expect, sinon} from '@loopback/testlab';
import {CattleTokenApplication} from '../../application';
import {
  loginResponse,
  reSendResponse,
  resetPasswordResponse,
  signUpResponse,
  validateEmailResponse,
} from '../../controllers/responses/user.response';
import {User} from '../../models';
import {UserCredential} from '../../models/user-credential.model';
import {CustomUserService} from '../../services/custom-user.service';
import {TOKEN_EXPIRES_IN, TOKEN_SECRET} from '../../utils/others';
import {projectRepository, userRepository} from '../helpers/repository.helpers';
import {errorResponseBody, setupApplication, validateResponseSchema} from '../helpers/test-helper';
import {
  anyCredentialsForSignup,
  anyUuid,
  createCredentialsForUserTest,
  createTestUser,
  deletableUsers,
  deleteAllDeletableUsers,
  invalidFormatEmail,
  nonexistentCredential,
  tooShortPassword,
  userCredentialsWithoutUserId,
} from '../helpers/user.helper';

describe('User (acceptance)', () => {
  let app: CattleTokenApplication;
  let client: Client;
  let activeCredential: Partial<UserCredential> | undefined;
  let inactiveCredential: Partial<UserCredential> | undefined;
  let customUserService: CustomUserService;
  let userTestWithId: User;
  const routes = {
    login: '/users/login',
    signup: '/users/signup',
    resend: '/resend-email',
    preReset: '/users/prereset',
    redirect: '/users/reset-password/redirect',
    resetPassword: '/users/reset-password',
    validateEmail: '/validate-email',
      };
  before(async () => {
    ({app, client} = await setupApplication());

    activeCredential = userCredentialsWithoutUserId.find(credential => credential.active);
    inactiveCredential = userCredentialsWithoutUserId.find(credential => !credential.active);
    if (!activeCredential || !inactiveCredential) {
      throw Error('Credential data not found');
    }
  });
  after(async () => {
    await app.stop();
  });

  const {testUser, testUser2} = deletableUsers;

  describe(`Route: ${routes.login}`, () => {
    before(beforeEach);
    after(afterEach);

    it('Should return 423 for not verified email', async () => {
      await client
        .post(routes.login)
        .send({email: testUser.email, password: activeCredential?.password})
        .expect(423, errorResponseBody(loginResponse, 423));
    });

    it('Should return a valid error for inactive password', async () => {
      await userRepository.updateAll({emailVerified: true}, {email: testUser.email});
      await client
        .post(routes.login)
        .send({email: testUser.email, password: inactiveCredential?.password})
        .expect(403, errorResponseBody(loginResponse, 403));
    });

    it('Should return 401 for incorrect email and password', async () => {
      await client
        .post(routes.login)
        .send({email: 'somemail@mail.com', password: 'somePassword'})
        .expect(401, errorResponseBody(loginResponse, 401));
    });

    it('Should return 401 for incorrect password', async () => {
      await client
        .post(routes.login)
        .send({email: testUser.email, password: 'somePassword'})
        .expect(401, errorResponseBody(loginResponse, 401));
    });

    it('Should return a token with email', async () => {
      await userRepository.updateAll({emailVerified: true}, {email: testUser.email});
      await client
        .post(routes.login)
        .send({email: testUser.email, password: activeCredential?.password})
        .expect(200)
        .expect(async res => {
          await validateResponseSchema(res, loginResponse, 200);
        });
    });
  });

  describe(`Route: ${routes.signup}`, () => {
    before(beforeEach);
    after(afterEach);


    it('Should return valid errors from validation', async () => {
      await client
        .post(routes.signup)
        .send({...anyCredentialsForSignup, ...tooShortPassword})
        .expect(422)
        .expect(res => {
          expect(res.body).to.containDeep(errorResponseBody(signUpResponse, 422));
        });
      await client
        .post(routes.signup)
        .send({...anyCredentialsForSignup, ...invalidFormatEmail})
        .expect(422)
        .expect(res => {
          expect(res.body).to.containDeep(errorResponseBody(signUpResponse, 422));
        });
    });

    it('Should return valid errors from empty fields', async () => {
      await client
        .post(routes.signup)
        .send({email: '', password: 'newPassword'})
        .expect(422)
        .expect(res => {
          expect(res.body).to.containDeep(errorResponseBody(signUpResponse, 422));
        });
      await client
        .post(routes.signup)
        .send({email: testUser2.email, password: ''})
        .expect(422)
        .expect(res => {
          expect(res.body).to.containDeep(errorResponseBody(signUpResponse, 422));
        });
    });

    it('Should not allow signup user if email already exist', async () => {
      await client
        .post(routes.signup)
        .send({email: testUser.email, password: 'NewPassword'})
        .expect(400)
        .expect(async res => {
          await validateResponseSchema(res, signUpResponse, 400);
        });
    });

    it('Should not allow role or verified in body', async () => {
      //delete testUser2.role;
      await client
        .post(routes.signup)
        .send({...testUser2, password: 'NewPassword'})
        .expect(422)
        .expect(res => {
          expect(res.body).to.containDeep(errorResponseBody(signUpResponse, 422));
        });
    });

    it('Should create user successfully', async () => {
      await client
        .post(routes.signup)
        .send({email: testUser2.email, password: 'NewPassword'})
        .expect(200)
        .expect(async res => {
          await validateResponseSchema(res, signUpResponse, 200);
        });
    });

    it('Should show unverified new user signed', async () => {
      await client
        .post(routes.login)
        .send({email: testUser2.email, password: 'NewPassword'})
        .expect(423);
    });

    it('Should throw 422 for password with spaces', async () => {
      await client
        .post(routes.signup)
        .send({email: testUser2.email, password: '          '})
        .expect(422);
    });

    it('Should throw 422 for password no ascii characters', async () => {
      await client
        .post(routes.signup)
        .send({email: testUser2.email, password: '😀😀😀😀😀😀😀😀😀😀😀'})
        .expect(422);
    });
  });

  describe(`Route: ${routes.resend}`, () => {
    before(beforeEach);
    after(afterEach);

    it('Inexistent email', async () => {
      await client
        .post(routes.resend)
        .send({email: nonexistentCredential.email})
        .expect(404)
        .expect(async res => {
          await validateResponseSchema(res, reSendResponse, 404);
        });
    });

    it('Should resend email', async () => {
      await userRepository.updateAll({emailVerified: false}, {email: testUser.email});
      await client
        .post(routes.resend)
        .send({email: testUser.email})
        .expect(200)
        .expect(async res => {
          await validateResponseSchema(res, reSendResponse, 200);
        });
    });
  });

  describe(`Route: ${routes.preReset}`, () => {
    before(beforeEach);
    after(afterEach);

    it('Empty email', async () => {
      await client
        .post(routes.preReset)
        .send({email: ''})
        .expect(422)
        .expect(async res => {
          await validateResponseSchema(res, resetPasswordResponse, 422);
        });
    });
    it('User not found', async () => {
      await client
        .post(routes.preReset)
        .send({email: nonexistentCredential.email})
        .expect(404)
        .expect(async res => {
          await validateResponseSchema(res, resetPasswordResponse, 404);
        });
    });
    it('User verified', async () => {
      await client
        .post(routes.preReset)
        .send({email: testUser.email})
        .expect(200)
        .expect(async res => {
          await validateResponseSchema(res, resetPasswordResponse, 200);
        });
    });
  });

  describe(`Route: ${routes.resetPassword}`, () => {
    before(beforeEach);
    after(afterEach);

    it('For empty token or password', async () => {
      await userRepository.updateAll({emailVerified: true}, {email: testUser.email});
      const token = await customUserService.tokenUserId(userTestWithId.id, 3600);
      await client
        .post(routes.resetPassword)
        .send({newPassword: '', token})
        .expect(422)
        .expect(res => {
          expect(res.body).to.containDeep(errorResponseBody(resetPasswordResponse, 422));
        });
      await client
        .post(routes.resetPassword)
        .send({newPassword: 'newPassword', token: ''})
        .expect(422)
        .expect(res => {
          expect(res.body).to.containDeep(errorResponseBody(resetPasswordResponse, 422));
        });
    });

    it('For password with spaces', async () => {
      await userRepository.updateAll({emailVerified: true}, {email: testUser.email});
      const token = await customUserService.tokenUserId(userTestWithId.id, 3600);
      await client
        .post(routes.resetPassword)
        .send({newPassword: '          ', token})
        .expect(422)
        .expect(res => {
          expect(res.body).to.containDeep(errorResponseBody(resetPasswordResponse, 422));
        });
    });

    it('For password without ascii characters', async () => {
      await userRepository.updateAll({emailVerified: true}, {email: testUser.email});
      const token = await customUserService.tokenUserId(userTestWithId.id, 3600);
      await client
        .post(routes.resetPassword)
        .send({newPassword: '😙😙😙😙😙😙😙😙😙😙😙😙', token})
        .expect(422)
        .expect(res => {
          expect(res.body).to.containDeep(errorResponseBody(resetPasswordResponse, 422));
        });
    });

    it('For invalid token', async () => {
      await client
        .post(routes.resetPassword)
        .send({newPassword: 'newPassword', token: 'invalidToken'})
        .expect(422)
        .expect(res => {
          expect(res.body).to.containDeep(errorResponseBody(resetPasswordResponse, 422));
        });
    });
    it('Valid token but does not exist user', async () => {
      const token = await customUserService.tokenUserId(anyUuid, 3600);
      await client
        .post(routes.resetPassword)
        .send({newPassword: 'newPassword', token})
        .expect(404)
        .expect(async res => {
          await validateResponseSchema(res, resetPasswordResponse, 404);
        });
    });

    it('User not verified', async () => {
      await userRepository.updateAll({emailVerified: false}, {email: testUser.email});
      const token = await customUserService.tokenUserId(userTestWithId.id, 3600);
      await client
        .post(routes.resetPassword)
        .send({newPassword: 'newPassword', token})
        .expect(423, errorResponseBody(resetPasswordResponse, 423));
    });

    it('Expired token', async () => {
      await userRepository.updateAll({emailVerified: true}, {email: testUser.email});
      const token = await customUserService.tokenUserId(userTestWithId.id, 0);
      await client
        .post(routes.resetPassword)
        .send({newPassword: 'newPassword', token})
        .expect(401)
        .expect(async res => {
          await validateResponseSchema(res, resetPasswordResponse, 401);
        });
    });

    it('Valid change of password', async () => {
      await userRepository.updateAll({emailVerified: true}, {email: testUser.email});
      const token = await customUserService.tokenUserId(userTestWithId.id, 3600);
      await client
        .post(routes.resetPassword)
        .send({newPassword: 'newPassword', token})
        .expect(200)
        .expect(async res => {
          await validateResponseSchema(res, resetPasswordResponse, 200);
        });
      //updated password, before password should be inactive
      await client
        .post(routes.login)
        .send({email: testUser.email, password: activeCredential?.password})
        .expect(403, errorResponseBody(loginResponse, 403));

      //after password change, should throw 400 by trying to change same password
      await client
        .post(routes.resetPassword)
        .send({newPassword: 'newPassword', token})
        .expect(400)
    });
  });

  describe(`Route: ${routes.validateEmail}`, () => {
    before(beforeEach);
    after(afterEach);

    it('Invalid jwt token', async () => {
      await client
        .post(routes.validateEmail)
        .send({token: 'anyTOken'})
        .expect(422)
        .expect(res => {
          expect(res.body).to.containDeep(errorResponseBody(validateEmailResponse, 422));
        });
    });

    it('Valid token but does not exist user', async () => {
      const token = await customUserService.tokenUserId(anyUuid, 3600);
      await client
        .post(routes.validateEmail)
        .send({token})
        .expect(404)
        .expect(async res => {
          await validateResponseSchema(res, validateEmailResponse, 404);
        });
    });

    it('User already verified', async () => {
      await userRepository.updateAll({emailVerified: true}, {email: userTestWithId.email});
      const token = await customUserService.tokenUserId(userTestWithId.id, 3600);
      await client.post(routes.validateEmail).send({token}).expect(409, errorResponseBody(validateEmailResponse, 409));
    });

    it('Expired token', async () => {
      await userRepository.updateAll({emailVerified: false}, {email: userTestWithId.email});
      const token = await customUserService.tokenUserId(userTestWithId.id, 0);
      await client
        .post(routes.validateEmail)
        .send({token})
        .expect(401)
        .expect(async res => {
          await validateResponseSchema(res, validateEmailResponse, 401);
        });
    });

    it('User not verified', async () => {
      await userRepository.updateAll({emailVerified: false}, {email: userTestWithId.email});
      const token = await customUserService.tokenUserId(userTestWithId.id, 3600);
      await client
        .post(routes.validateEmail)
        .send({token})
        .expect(200)
        .expect(async res => {
          await validateResponseSchema(res, validateEmailResponse, 200);
        });
    });
  });

  async function beforeEach() {
    await deleteAllDeletableUsers();
    userTestWithId = await createTestUser();
    await createCredentialsForUserTest();
    customUserService = new CustomUserService(userRepository, projectRepository, TOKEN_SECRET, TOKEN_EXPIRES_IN);
  }

  async function afterEach() {
    await deleteAllDeletableUsers();
  }
});
