import { useMutation, useQuery, useQueryClient } from 'react-query'
import { toast } from 'react-toastify'
import { API_ENDPOINTS } from './client/api-endpoints'
import { solanaInvestmentsClient } from './client/solanaInvestments'
import type { CreateSolanaInvestmentInput, SolanaInvestment } from '@/types/solana-types'
import type { CalculateReturnsBody, ClaimReturnBody, ConfirmInvestmentBody } from './client/solanaInvestments'

export const useSolanaInvestmentsQuery = () => {
  const { data, error, isLoading } = useQuery(
    [API_ENDPOINTS.SOLANA_INVESTMENTS],
    () => solanaInvestmentsClient.findAll(),
    { refetchOnWindowFocus: true }
  )

  return {
    investments: data ?? [],
    error,
    isLoading,
  }
}

export const useSolanaInvestmentQuery = (investmentId: string) => {
  const { data, error, isLoading } = useQuery(
    [API_ENDPOINTS.SOLANA_INVESTMENTS, investmentId],
    () => solanaInvestmentsClient.getByInvestmentId(investmentId),
    { enabled: !!investmentId }
  )

  return {
    investment: data,
    error,
    isLoading,
  }
}

export const useSolanaInvestmentsByCampaignQuery = (campaignId: string) => {
  const { data, error, isLoading } = useQuery(
    [API_ENDPOINTS.SOLANA_INVESTMENTS, 'by-campaign', campaignId],
    () => solanaInvestmentsClient.getByCampaignId(campaignId),
    { enabled: !!campaignId, refetchOnWindowFocus: true }
  )

  return {
    investments: data ?? [],
    error,
    isLoading,
  }
}

export const useSolanaInvestmentsByInvestorQuery = (investor: string) => {
  const { data, error, isLoading } = useQuery(
    [API_ENDPOINTS.SOLANA_INVESTMENTS, 'by-investor', investor],
    () => solanaInvestmentsClient.getByInvestor(investor),
    { enabled: !!investor }
  )

  return {
    investments: data ?? [],
    error,
    isLoading,
  }
}

export const useSolanaInvestmentTotalQuery = (campaignId: string) => {
  const { data, error, isLoading } = useQuery(
    [API_ENDPOINTS.SOLANA_INVESTMENTS, 'total', campaignId],
    () => solanaInvestmentsClient.getTotalInvested(campaignId),
    { enabled: !!campaignId, refetchOnWindowFocus: true }
  )

  return {
    totalInvested: Number(data?.totalInvested) || 0,
    error,
    isLoading,
  }
}

export const useInvestInCampaignMutation = () => {
  const queryClient = useQueryClient()

  return useMutation(
    (input: CreateSolanaInvestmentInput) => solanaInvestmentsClient.invest(input),
    {
      onSuccess: (_data: SolanaInvestment) => {
        toast.success('Inversión registrada correctamente. Estado: pendiente de confirmación.')
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_INVESTMENTS])
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_CAMPAIGNS])
      },
      onError: (error: any) => {
        const message =
          error?.response?.data?.error?.message ||
          error?.message ||
          'Error al registrar la inversión'
        toast.error(message)
      },
    }
  )
}

export const useConfirmInvestmentMutation = () => {
  const queryClient = useQueryClient()

  return useMutation(
    ({ investmentId, data }: { investmentId: string; data: ConfirmInvestmentBody }) =>
      solanaInvestmentsClient.confirmInvestment(investmentId, data),
    {
      onSuccess: () => {
        toast.success('Inversión confirmada correctamente.')
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_INVESTMENTS])
      },
      onError: (error: any) => {
        const message =
          error?.response?.data?.error?.message ||
          error?.message ||
          'Error al confirmar la inversión'
        toast.error(message)
      },
    }
  )
}

export const useCalculateReturnsMutation = () => {
  const queryClient = useQueryClient()

  return useMutation(
    ({ campaignId, data }: { campaignId: string; data?: CalculateReturnsBody }) =>
      solanaInvestmentsClient.calculateReturns(campaignId, data),
    {
      onSuccess: (result) => {
        toast.success(`Retornos calculados para ${result.updatedCount} inversiones.`)
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_INVESTMENTS])
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_CAMPAIGNS])
      },
      onError: (error: any) => {
        const message =
          error?.response?.data?.error?.message ||
          error?.message ||
          'Error al calcular retornos'
        toast.error(message)
      },
    }
  )
}

export const useClaimReturnMutation = () => {
  const queryClient = useQueryClient()

  return useMutation(
    ({ investmentId, data }: { investmentId: string; data?: ClaimReturnBody }) =>
      solanaInvestmentsClient.claimReturn(investmentId, data),
    {
      onSuccess: () => {
        toast.success('Retorno reclamado correctamente.')
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_INVESTMENTS])
      },
      onError: (error: any) => {
        const message =
          error?.response?.data?.error?.message ||
          error?.message ||
          'Error al reclamar el retorno'
        toast.error(message)
      },
    }
  )
}

export const useRefundInvestmentMutation = () => {
  const queryClient = useQueryClient()

  return useMutation(
    (investmentId: string) => solanaInvestmentsClient.refundInvestment(investmentId),
    {
      onSuccess: () => {
        toast.success('Inversión reembolsada correctamente.')
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_INVESTMENTS])
      },
      onError: (error: any) => {
        const message =
          error?.response?.data?.error?.message ||
          error?.message ||
          'Error al reembolsar la inversión'
        toast.error(message)
      },
    }
  )
}
