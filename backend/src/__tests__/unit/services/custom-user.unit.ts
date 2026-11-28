import {HttpErrors} from '@loopback/rest';
import {expect} from '@loopback/testlab';
import {promisify} from 'util';
import {CustomUserService} from '../../../services';
import {FRONTEND_DOMAIN} from '../../../utils/others';
import {createLoginTestUsers, createTestUser, deleteUsersByIds, normalUser} from '../../helpers/auth.helpers';
import {testEmailUser} from '../../helpers/custom-user.unit.helpers';
import {projectRepository, userCredentialRepository, userRepository} from '../../helpers/repository.helpers';
const jwt = require('jsonwebtoken');

const verifyAsync = promisify(jwt.verify);

describe('Cusstom JWT service', () => {
  let service: CustomUserService;
  let usersToDelete: string[] = [];
  const envBackup = {...process.env};

  before(givenService);

  describe('verifyCredentials() test:', () => {
    let deleteTestUsers: () => Promise<void>;

    before(async () => {
      deleteTestUsers = await createLoginTestUsers();
    });

    after(async () => {
      await deleteTestUsers();
      await deleteUsersByIds(usersToDelete);
      usersToDelete = [];
    });

    it('Should throw Unauthorized error when email is not found in the database', async () => {
      const credentials = {email: 'nonexistent@example.com', password: 'password'};

      await expect(service.verifyCredentials(credentials))
        .to.be.rejectedWith(HttpErrors.Unauthorized);
    });

    it('Should throw Unauthorized error when no credentials are found for the user', async () => {
      const user = await userRepository.create({email: 'mock@example.com'});
      usersToDelete.push(user.id);

      await expect(service.verifyCredentials({email: user.email, password: ''}))
        .to.be.rejectedWith(HttpErrors.Unauthorized);
    });

    it('Should throw Unauthorized error when password doesn\'t match any stored credentials', async () => {
      await expect(service.verifyCredentials({email: normalUser.email, password: 'wrongPassword'}))
        .to.be.rejectedWith(HttpErrors.Unauthorized);
    });

    it('Should throw Forbidden error when the matching credential is not active', async () => {
      const obsoleteUser = await createTestUser({...normalUser, email: 'obsoleteUser@example.com'});
      usersToDelete.push(obsoleteUser.user.id);
      await userCredentialRepository.updateById(obsoleteUser.credentials.id, {active: false});

      await expect(service.verifyCredentials({email: 'obsoleteUser@example.com', password: normalUser.password}))
        .to.be.rejectedWith(HttpErrors.Forbidden);
    });

    it('Should return CustomUser object when credentials are valid and active', async () => {
      const userObject = await service.verifyCredentials(normalUser);
      expect(userObject.email).to.equal(normalUser.email);
    });

    it('Should correctly handle case-sensitive email addresses', async () => {
      await expect(service.verifyCredentials({email: 'Normal@example.com', password: normalUser.password}))
        .to.be.rejectedWith(HttpErrors.Unauthorized);
    });

    it('Should not expose raw password data in the returned CustomUser object', async () => {
      const userObject = await service.verifyCredentials(normalUser);

      expect(userObject.userCredentials).not.to.be.null();
      expect(userObject.userCredentials.password).not.equal(normalUser.password);
    });

  });

  describe('tokenUserId() test:', () => {
    it('Should generate a valid JWT token when given a user ID and expiration time', async () => {
      const userId = 'testUserId';
      const expirationTime = 3600; // 1 hour in seconds
      const token = await service.tokenUserId(userId, expirationTime);

      expect(token).to.be.a.String();

      const decodedToken = await verifyAsync(token, process.env.TOKEN_SECRET);
      expect(decodedToken).to.have.property('userId', userId);
      expect(decodedToken).to.have.property('exp');

      const tokenExpiration = new Date(decodedToken.exp * 1000);
      const expectedExpiration = new Date(Date.now() + expirationTime * 1000);
      expect(tokenExpiration).to.be.approximately(expectedExpiration.valueOf(), 1000); // Allow 1 second tolerance
    });

    it('Should create a token that can be successfully verified using the same secret', async () => {
      const userId = 'testUserId';
      const expirationTime = 3600; // 1 hour in seconds
      const token = await service.tokenUserId(userId, expirationTime);

      expect(token).to.be.a.String();

      const decodedToken = await verifyAsync(token, process.env.TOKEN_SECRET);
      expect(decodedToken).to.have.property('userId', userId);
    });

    it('Should throw an error if the expiration time is negative', async () => {
      const userId = 'testUserId';
      const negativeExpiration = -3600;

      await expect(service.tokenUserId(userId, negativeExpiration))
        .to.be.rejectedWith(Error);
    });
  });

  describe('buildEmailToVerify() test:', () => {
    beforeEach(restoreEnv);
    after(restoreEnv);


    it('Should correctly construct the verification link using the provided domain and token', async () => {
      const result = await service.buildEmailToVerify(testEmailUser);

      expect(result.html).to.containEql(FRONTEND_DOMAIN);
      expect(result.html).to.containEql('testUserId');
    });

    it('Should use the user\'s email address as the destination for the verification email', async () => {
      const result = await service.buildEmailToVerify(testEmailUser);

      expect(result.to).to.eql(testEmailUser.email);
    });

  });

  describe('passiveActiveVerifyNotification() test:', () => {
    beforeEach(restoreEnv);
    after(restoreEnv);


    it('Should correctly construct the verification link using the provided domain and token', async () => {
      const result = await service.passiveActiveVerifyNotification(testEmailUser, true);

      expect(result.html).to.containEql(FRONTEND_DOMAIN);
    });

    it('Should use the user\'s email address as the destination for the verification email', async () => {
      const result = await service.passiveActiveVerifyNotification(testEmailUser, true);
      expect(result.to).to.eql(testEmailUser.email);
    });

  });

  describe('emailToReset() test:', () => {
    beforeEach(restoreEnv);
    after(restoreEnv);


    it('Should correctly construct the verification link using the provided domain and token', async () => {
      const result = await service.emailToReset(testEmailUser);

      expect(result.html).to.containEql(FRONTEND_DOMAIN);
    });

    it('Should use the user\'s email address as the destination for the verification email', async () => {
      const result = await service.emailToReset(testEmailUser);
      expect(result.to).to.eql(testEmailUser.email);
    });

  });

  describe('emailForRejection() test:', () => {
    beforeEach(restoreEnv);
    after(restoreEnv);


    it('Should correctly construct the link using the provided domain and token', async () => {
      const result = await service.emailForRejection(testEmailUser, '');

      expect(result.html).to.containEql(FRONTEND_DOMAIN);
    });

    it('Should use the user\'s email address as the destination for the email', async () => {
      const result = await service.emailForRejection(testEmailUser, '');
      expect(result.to).to.eql(testEmailUser.email);
    });


    it('Should use the reason property in the email', async () => {
      const reason = 'a testing reason'
      const result = await service.emailForRejection(testEmailUser, reason);
      expect(result.html).to.containEql(reason);
    });
  });

  async function givenService() {
    const token = process.env.TOKEN_SECRET;
    const expiration = process.env.TOKEN_EXPIRES_IN;

    if (!token || !expiration) {
      throw new Error('Missing environment variables for JWT_SECRET and JWT_EXPIRES_IN');
    }

    service = new CustomUserService(userRepository, projectRepository, token, expiration);
  }

  function restoreEnv() {
    process.env = {...envBackup};
  }
});
