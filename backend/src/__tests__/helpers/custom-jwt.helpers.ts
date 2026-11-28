import {UserProfile, securityId} from '@loopback/security';

export const mockUserProfile: UserProfile = {
  [securityId]: '1234',
  name: 'John Doe',
  email: 'john@example.com',
  role: 'user',
};

export const mockUserProfile2: UserProfile = {
  [securityId]: '5678',
  name: 'Jane Smith',
  email: 'jane@example.com',
  role: 'admin',
};
