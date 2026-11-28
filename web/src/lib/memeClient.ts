export type MemeTokenSummary = {
  slug: string
  symbol: string
  name: string
  mint: string
  projectId: string
  projectPda: string
  campaignId: string | null
  campaignPda: string | null
  vaultPda: string | null
  state: string | null
  startDate: string | null
  endDate: string | null
  durationDays: number | null
  supply: number
  decimals: number
  fundingGoal: number | null
  minFundingGoal: number | null
  totalRaised: number
  totalCollateral: number
  holders: number
  investmentsCount: number
  progressPct: number
  impliedPrice: number | null
  displayPrice: string | null
  authority: string
  platformId: string
  tagline: string | null
  mascotImage: string | null
  theme: Record<string, unknown> | null
  socials: Record<string, unknown> | null
  herd: Record<string, unknown> | null
  collateralMint: string | null
  cluster: string
}

export type BuildTxResult = {
  txData: string
  amount: number
  tokenMint: string
  campaignId: string
}

export type InvestInput = {
  symbol: string
  investor: string
  amountUsd: number
  txSignature: string
}

export type InvestResult = Record<string, unknown>

export const API_BASE = process.env.NEXT_PUBLIC_REST_API_ENDPOINT || 'http://localhost:5011/'

const join = (path: string) => `${API_BASE.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`

export class ApiError extends Error {
  status: number
  code: string | null

  constructor(status: number, message: string, code: string | null = null) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(join(path), {
      headers: { 'Content-Type': 'application/json' },
      ...init,
    })
  } catch (err) {
    throw new ApiError(0, 'No se pudo conectar con la API. Verifica que el backend esté corriendo.')
  }

  if (!res.ok) {
    let message = `Request failed with status ${res.status}`
    try {
      const body = await res.json()
      message = body?.error?.message || body?.message || message
    } catch {
      // keep default message
    }
    throw new ApiError(res.status, message)
  }

  return (await res.json()) as T
}

export const memeClient = {
  getBySymbol(symbol: string) {
    return request<MemeTokenSummary>(`public/meme-tokens/${symbol.toUpperCase()}`)
  },

  list() {
    return request<MemeTokenSummary[]>(`public/meme-tokens`)
  },

  buildTx(symbol: string, investor: string, amountUsd: number) {
    return request<BuildTxResult>(`public/meme-tokens/${symbol.toUpperCase()}/build-tx`, {
      method: 'POST',
      body: JSON.stringify({ investor, amountUsd }),
    })
  },

  invest({ symbol, investor, amountUsd, txSignature }: InvestInput) {
    return request<InvestResult>(`public/meme-tokens/${symbol.toUpperCase()}/invest`, {
      method: 'POST',
      body: JSON.stringify({ investor, amountUsd, txSignature }),
    })
  },
}