/**
 * Project API client for E2E tests.
 * Real backend: SolanaProjectController
 * Endpoints: POST/GET /solana-projects, GET /solana-projects/{projectId}
 */

import { withAuth } from './client';
import { PROJECT_CONFIG } from '../fixtures/test-data';

export interface CreateProjectInput {
  name: string;
  symbol: string;
  supply: number;
  decimals: number;
  authority: string;
  platformId: string;
  metadata?: Record<string, any>;
}

export interface SolanaProjectResponse {
  id: string;
  projectId: string;
  name: string;
  symbol: string;
  supply: number;
  decimals: number;
  projectPda: string;
  mintPda: string;
  metadataPda: string;
  authority: string;
  status: string;
  platformId: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

/**
 * Create a new Solana project.
 * POST /solana-projects
 * Auth: ADM, SUPER
 */
export async function createProject(
  token: string,
  input: CreateProjectInput
): Promise<SolanaProjectResponse> {
  const api = withAuth(token);
  const response = await api.post('/solana-projects', input);
  return response.data as SolanaProjectResponse;
}

/**
 * Get project by projectId.
 * GET /solana-projects/{projectId}
 */
export async function getProject(
  token: string,
  projectId: string
): Promise<SolanaProjectResponse | null> {
  const api = withAuth(token);
  try {
    const response = await api.get(`/solana-projects/${projectId}`);
    return response.data as SolanaProjectResponse;
  } catch (error: any) {
    if (error.response?.status === 404) return null;
    throw error;
  }
}

/**
 * List all projects.
 * GET /solana-projects
 */
export async function listProjects(
  token: string
): Promise<SolanaProjectResponse[]> {
  const api = withAuth(token);
  const response = await api.get('/solana-projects');
  return response.data as SolanaProjectResponse[];
}

/**
 * Create a project with default E2E test configuration.
 * Uses a unique runId suffix in platformId and symbol to avoid collisions on retries.
 */
export async function createDefaultProject(
  token: string,
  authority: string,
  runId?: string
): Promise<SolanaProjectResponse> {
  const suffix = runId ? `-${runId.slice(0, 8)}` : '';
  const symSuffix = runId ? runId.replace(/\D/g, '').slice(-4) : '';
  return createProject(token, {
    name: PROJECT_CONFIG.name,
    symbol: `${PROJECT_CONFIG.symbol}${symSuffix}`,
    supply: PROJECT_CONFIG.supply,
    decimals: PROJECT_CONFIG.decimals,
    authority,
    platformId: `cattle-token-platform-e2e${suffix}`,
    metadata: PROJECT_CONFIG.metadata,
  });
}
