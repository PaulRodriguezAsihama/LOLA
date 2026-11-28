/**
 * Auth API client for E2E tests.
 * Real backend endpoints: POST /users/login, GET /whoAmI
 */

import { API_BASE_URL, apiClient } from './client';

export interface LoginResponse {
  token: string;
  verificationState?: string;
}

/**
 * Login with email + password + isAdmin flag.
 * Backend: POST /users/login
 * Body: { email, password, isAdmin }
 */
export async function loginAs(
  email: string,
  password: string,
  isAdmin: boolean = true
): Promise<LoginResponse> {
  const response = await apiClient.post(`${API_BASE_URL}/users/login`, {
    email,
    password,
    isAdmin,
  });
  return response.data as LoginResponse;
}

/**
 * Login as platform super admin.
 */
export async function loginAsSuperAdmin(): Promise<LoginResponse> {
  return loginAs(
    process.env.ADMIN_EMAIL || 'admin@cattle-token.com',
    process.env.ADMIN_PASSWORD || 'Admin123!',
    true
  );
}

/**
 * Login as operations user.
 */
export async function loginAsOperations(): Promise<LoginResponse> {
  return loginAs(
    process.env.OPERATIONS_EMAIL || 'operations@cattle-token.com',
    process.env.OPERATIONS_PASSWORD || 'Operations123!',
    true
  );
}

/**
 * Validate JWT token via GET /whoAmI.
 * Returns user id if token is valid, null otherwise.
 */
export async function validateToken(token: string): Promise<string | null> {
  try {
    const response = await apiClient.get(`${API_BASE_URL}/whoAmI`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data?.id || null;
  } catch {
    return null;
  }
}
