import {expect} from '@loopback/testlab';
import {User} from '../../../models';
import {userRepository} from '../../helpers/repository.helpers';
import {
  createCredentialsForUserTest,
  createTestUser,
  deletableUsers,
  deleteAllDeletableUsers,
  userCredentialsWithoutUserId
} from '../../helpers/user.helper';

describe('User Repository', () => {
  let userInDb: User;

  before(async () => {
    await deleteAllDeletableUsers()
    await createTestUser();
  });

  after(async () => {
    await deleteAllDeletableUsers();
  });

  describe('CRUD testing', () => {
    before(async () => {
      userInDb = (await userRepository.findOne({where: {email: deletableUsers.testUser.email}}))!;
    });

    it('Should update a users name', async () => {
      const userId = userInDb.id;
      const newName = 'Paul Rodriguez';
      await userRepository.updateById(userId, {name: newName});
      const newUser = await userRepository.findById(userId);
      expect(newUser.name).to.be.equal(newName);
    });

    it('Should delete by id', async () => {
      await userRepository.deleteById(userInDb.id);
      const userDeleted = await userRepository.find({where: {email: deletableUsers.testUser.email}});
      expect(userDeleted).to.be.length(0);
    });

    it('Create a valid user ', async () => {
      await userRepository.create(deletableUsers.testUser);
      expect(userInDb).to.containDeep(deletableUsers.testUser);
    });
  });

  describe('Specific cases', () => {
    it('Should not permit create user with same email ', async () => {
      await expect(userRepository.create(deletableUsers.testUser)).to.be.rejected();
    });
  });

  describe('Credentials', () => {
    before(async () => {
      userInDb = (await userRepository.findOne({where: {email: deletableUsers.testUser.email}}))!;
    });

    after(async () => {
      await deleteAllDeletableUsers();
    });

    it('User without credentials should get empty array ', async () => {
      const credentials = await userRepository.findCredentials(userInDb.id);
      expect(credentials).to.be.an.Array();
      expect(credentials).to.be.empty();
    });

    it('Should get array of credentials', async () => {
      const allCredentials = await createCredentialsForUserTest();

      expect(allCredentials.length).to.be.equal(userCredentialsWithoutUserId.length);
    });
  });
});
