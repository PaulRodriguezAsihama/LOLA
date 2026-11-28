import { useMutation, useQuery, useQueryClient } from 'react-query'
import { toast } from 'react-toastify'
import { API_ENDPOINTS } from './client/api-endpoints'
import { memeClient } from './client/meme'
import { solanaCampaignsClient } from './client/solanaCampaigns'
import type { SolanaCampaign, SolanaProject } from '@/types/solana-types'

/** USDT has 6 decimals on Solana. */
export const USDT_DECIMALS = 6
export const toMicroUsdt = (usd: number) => Math.round(usd * 10 ** USDT_DECIMALS)

export type LaunchMemeInput = {
  name: string
  symbol: string
  tagline?: string
  mascotImage?: string
  xHandle?: string
  telegram?: string
  supply: number
  decimals: number
  goalUsd: number
  softCapUsd: number
  /** Editable duration in days. Default 210 (~7 months). */
  durationDays: number
  collateralPct: number
  collateralMint?: string
  templateId: string
  platformId: string
  authority: string
  herdCount: number
  herdAvgPriceUsd: number
}

export type LaunchMemeResult = {
  project: SolanaProject
  campaign: SolanaCampaign
}

const buildDates = (durationDays: number) => {
  // Start immediately (with small buffer for network latency)
  const start = new Date(Date.now() + 30 * 1000)
  const end = new Date(start.getTime() + durationDays * 86400000)
  return { startDate: start.toISOString(), endDate: end.toISOString() }
}

export const useLaunchMemeMutation = () => {
  const queryClient = useQueryClient()

  return useMutation(
    async (input: LaunchMemeInput): Promise<LaunchMemeResult> => {
      const symbol = input.symbol.trim().toUpperCase()
      const fundingGoal = toMicroUsdt(input.goalUsd)
      const minFundingGoal = toMicroUsdt(input.softCapUsd)
      const collateralAmount = Math.floor((fundingGoal * input.collateralPct) / 100)
      // Implied fixed price: smallest USDT units per whole token.
      const tokenPrice = Math.max(1, Math.floor(fundingGoal / input.supply))
      const { startDate, endDate } = buildDates(input.durationDays)

      const project = await memeClient.createProject({
        name: input.name.trim(),
        symbol,
        supply: input.supply,
        decimals: input.decimals,
        authority: input.authority.trim(),
        platformId: input.platformId.trim(),
        tokenPrice,
        collateralMint: input.collateralMint || undefined,
        metadata: {
          kind: 'meme',
          slug: symbol,
          tagline: input.tagline?.trim() || undefined,
          mascotImage: input.mascotImage?.trim() || undefined,
          theme: { preset: 'vaca-crema', bg: '#FFF8E7', primary: '#00B4D8' },
          socials: {
            ...(input.xHandle?.trim() ? { x: input.xHandle.trim() } : {}),
            ...(input.telegram?.trim() ? { telegram: input.telegram.trim() } : {}),
          },
          herd: { count: input.herdCount, avgPriceUsd: input.herdAvgPriceUsd },
        },
      })

      const campaign = await solanaCampaignsClient.create({
        projectId: project.projectId,
        templateId: input.templateId,
        name: `${input.name.trim()} Launch`,
        description: input.tagline?.trim() || `Memecoin launch for ${symbol}`,
        fundingGoal,
        minFundingGoal,
        startDate,
        endDate,
        authority: input.authority.trim(),
        platformId: input.platformId.trim(),
        metadata: {
          kind: 'meme-launch',
          displayPrice: `${tokenPrice} micro-USDT / ${symbol}`,
          herd: { count: input.herdCount, avgPriceUsd: input.herdAvgPriceUsd },
          collateralMint: input.collateralMint || undefined,
        },
        collateralAmount,
        tokenPrice,
        collateralMint: input.collateralMint || undefined,
      })

      return { project, campaign }
    },
    {
      onSuccess: () => {
        toast.success('Memecoin lanzada correctamente')
      },
      onError: (error: any) => {
        const message =
          error?.response?.data?.error?.message ||
          error?.message ||
          'Error al lanzar la memecoin'
        toast.error(message)
      },
      onSettled: () => {
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_PROJECTS])
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_CAMPAIGNS])
        queryClient.invalidateQueries([API_ENDPOINTS.PUBLIC_MEME_TOKENS])
      },
    }
  )
}

export const useMemeTokenQuery = (symbol: string) => {
  const normalized = (symbol || '').trim().toUpperCase()
  const { data, error, isLoading } = useQuery(
    [API_ENDPOINTS.PUBLIC_MEME_TOKENS, normalized],
    () => memeClient.getBySymbol(normalized),
    { enabled: normalized.length >= 2, refetchOnWindowFocus: false }
  )

  return { meme: data, error, isLoading }
}
