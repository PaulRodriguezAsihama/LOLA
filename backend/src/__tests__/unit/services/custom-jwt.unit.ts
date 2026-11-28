import {HttpErrors} from '@loopback/rest';
import {UserProfile, securityId} from '@loopback/security';
import {expect} from '@loopback/testlab';
import {promisify} from 'util';
import {CustomJwtService} from '../../../services';
import {mockUserProfile, mockUserProfile2} from '../../helpers/custom-jwt.helpers';
const jwt = require('jsonwebtoken');

const verifyAsync = promisify(jwt.verify);

describe('Cusstom JWT service', () => {
  let service: CustomJwtService;
  const envBackup = {...process.env};

  describe('Creating service', () => {
    beforeEach(restoreEnv);
    after(restoreEnv);

    it('Should be created with the correct JWT secret and expiration time', () => {
      const token = process.env.TOKEN_SECRET;
      const expiration = process.env.TOKEN_EXPIRES_IN;

      if (!token || !expiration) {
        throw new Error('Missing environment variables for JWT_SECRET and JWT_EXPIRES_IN');
      }

      new CustomJwtService(token, expiration);
    });

    it('Should trow error when TOKEN_SECRET provided is not in the env', () => {
      expect(() => new CustomJwtService('any-secret', '21600000')).to.throw({
        message: 'TOKEN_SECRET environment variable not set'
      });
    });
  });


  describe('generateToken() tests:', () => {
    before(givenService);

    it('should throw an Unauthorized error when userProfile is null', async () => {
      await expect(service.generateToken(null as unknown as UserProfile))
        .to.be.rejectedWith(HttpErrors.Unauthorized, {message: 'Error generating token : userProfile is null'});
    });

    it('should throw an Unauthorized error when userProfile is undefined', async () => {
      await expect(service.generateToken(undefined as unknown as UserProfile))
        .to.be.rejectedWith(HttpErrors.Unauthorized, {message: 'Error generating token : userProfile is null'});
    });

    it('Should generate a valid JWT token with correct user information', async () => {
      const token = await service.generateToken(mockUserProfile);
      expect(token).to.be.String();

      const decodedToken = await verifyAsync(token, process.env.TOKEN_SECRET);
      expect(decodedToken).to.containDeep({
        id: mockUserProfile[securityId],
        name: mockUserProfile.name,
        email: mockUserProfile.email,
        role: mockUserProfile.role,
        type: mockUserProfile.role,
      });
      expect(decodedToken).to.have.property('exp');
    });

    it('Should use the correct JWT secret from the constructor', async () => {
      const token = await service.generateToken(mockUserProfile);
      expect(token).to.be.String();

      await expect(verifyAsync(token, process.env.TOKEN_SECRET)).to.be.fulfilled();
      await expect(verifyAsync(token, 'wrong_secret')).to.be.rejected();
    });

    it('Should use the correct JWT expiration time from the constructor', async () => {
      const customExpirationTime = '3600';
      const customService = new CustomJwtService(process.env.TOKEN_SECRET!, customExpirationTime);

      const token = await customService.generateToken(mockUserProfile);
      const decodedToken = await verifyAsync(token, process.env.TOKEN_SECRET);

      const tokenIssuedAt = decodedToken.iat;
      const tokenExpiresAt = decodedToken.exp;

      expect(tokenExpiresAt - tokenIssuedAt).to.equal(Number(customExpirationTime));
    });

    it('Should generate unique tokens for different user profiles', async () => {
      const token1 = await service.generateToken(mockUserProfile);
      const token2 = await service.generateToken(mockUserProfile2);

      expect(token1).to.not.equal(token2);
    });
  });

  describe('verifyToken() tests:', () => {
    before(givenService);

    it('Should throw an Unauthorized error when token is an empty string', async () => {
      await expect(service.verifyToken(''))
        .to.be.rejectedWith(HttpErrors.Unauthorized, {message: 'Error verifying token : \'token\' is null'});
    });

    it('Should throw an Unauthorized error when token is null', async () => {
      await expect(service.verifyToken(null as unknown as string))
        .to.be.rejectedWith(HttpErrors.Unauthorized, {message: 'Error verifying token : \'token\' is null'});
    });

    it('Should throw an Unauthorized error when token is invalid', async () => {
      const invalidToken = 'invalid.token.here';
      await expect(service.verifyToken(invalidToken))
        .to.be.rejectedWith(HttpErrors.Unauthorized, {message: /Error verifying token :/});
    });

    it('Should return a UserProfile object with correct properties when given a valid token', async () => {
      const token = await service.generateToken(mockUserProfile);

      const result = await service.verifyToken(token);

      expect(result).to.containEql({
        id: mockUserProfile[securityId],
        name: mockUserProfile.name,
        role: mockUserProfile.role,
        email: mockUserProfile.email,
        type: mockUserProfile.role
      });
    });

    it('Should handle tokens with missing fields in the payload', async () => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const {email, ...uncompleteProfile} = mockUserProfile;
      const token = await service.generateToken(uncompleteProfile);

      const result = await service.verifyToken(token);

      expect(result).to.containEql({
        name: mockUserProfile.name,
        id: mockUserProfile[securityId],
        role: mockUserProfile.role,
        email: undefined,
        type: mockUserProfile.role
      });
    });

    it('Should throw an Unauthorized error when token has expired', async () => {
      const expiredToken = jwt.sign(
        {id: 'user123', role: 'user'},
        process.env.TOKEN_SECRET,
        {expiresIn: '0s'}
      );

      await new Promise(resolve => setTimeout(resolve, 10)); // Wait for token to expire

      await expect(service.verifyToken(expiredToken))
        .to.be.rejectedWith(HttpErrors.Unauthorized, {message: /Error verifying token/});
    });

    it('Should handle tokens with additional unexpected fields', async () => {
      const overcompleteProfile = {...mockUserProfile, meta: 234};

      const token = await service.generateToken(overcompleteProfile);
      const result = await service.verifyToken(token);

      expect(result).not.has.property('meta');
    });

    it('Should throw an Unauthorized error when token signature is invalid', async () => {
      const validToken = await service.generateToken(mockUserProfile);
      const [header, payload] = validToken.split('.');
      const invalidToken = `${header}.${payload}.invalidSignature`;

      await expect(service.verifyToken(invalidToken))
        .to.be.rejectedWith(HttpErrors.Unauthorized, {message: /Error verifying token/});
    });

    it('Should throw an Unauthorized error with token with different secret', async () => {
      const invalidToken = jwt.sign(
        {id: 'user123', role: 'user'},
        'another-secret',
        {expiresIn: '100s'}
      );

      await expect(service.verifyToken(invalidToken))
        .to.be.rejectedWith(HttpErrors.Unauthorized, {message: /Error verifying token/});
    });
  });


  function givenService() {
    const token = process.env.TOKEN_SECRET;
    const expiration = process.env.TOKEN_EXPIRES_IN;

    if (!token || !expiration) {
      throw new Error('Missing environment variables for JWT_SECRET and JWT_EXPIRES_IN');
    }

    service = new CustomJwtService(token, expiration)
  }

  function restoreEnv() {
    process.env = {...envBackup};
  }
});
