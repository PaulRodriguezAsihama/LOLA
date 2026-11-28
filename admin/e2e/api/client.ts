/**
 * Shared API client configuration for E2E tests.
 * Axios instance pre-configured for the backend API.
 */

import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';

export const API_BASE_URL = process.env.BACKEND_URL || 'http://localhost:5011';
export const API_TIMEOUT = 30_000;

/**
 * Create an Axios client with the provided token.
 */
export function createApiClient(token?: string): AxiosInstance {
  const config: AxiosRequestConfig = {
    baseURL: API_BASE_URL,
    timeout: API_TIMEOUT,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  };

  return axios.create(config);
}

/**
 * Default API client (unauthenticated).
 * Use `withAuth()` to get an authenticated client.
 */
export const apiClient = createApiClient();

/**
 * Create an authenticated API client with a bearer token.
 */
export function withAuth(token: string): AxiosInstance {
  return createApiClient(token);
}
