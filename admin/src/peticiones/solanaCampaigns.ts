import { useMutation, useQuery, useQueryClient } from 'react-query'
import { toast } from 'react-toastify'
import { API_ENDPOINTS } from './client/api-endpoints'
import { solanaCampaignsClient } from './client/solanaCampaigns'
import type { CreateSolanaCampaignInput } from '@/types/solana-types'

export const useSolanaCampaignsQuery = () => {
  const { data, error, isLoading } = useQuery(
    [API_ENDPOINTS.SOLANA_CAMPAIGNS],
    () => solanaCampaignsClient.findAll(),
    { refetchOnWindowFocus: true }
  )

  return {
    campaigns: data ?? [],
    error,
    isLoading,
  }
}

export const useTestCampaignsQuery = () => {
  const { data, error, isLoading } = useQuery(
    [API_ENDPOINTS.SOLANA_CAMPAIGNS, 'test'],
    () => solanaCampaignsClient.findTestCampaigns(),
    { refetchOnWindowFocus: true }
  )

  return {
    campaigns: data ?? [],
    error,
    isLoading,
  }
}

export const useSolanaCampaignQuery = (campaignId: string) => {
  const { data, error, isLoading } = useQuery(
    [API_ENDPOINTS.SOLANA_CAMPAIGNS, campaignId],
    () => solanaCampaignsClient.getByCampaignId(campaignId),
    { enabled: !!campaignId }
  )

  return {
    campaign: data,
    error,
    isLoading,
  }
}

export const useSolanaCampaignsByProjectQuery = (projectId: string) => {
  const { data, error, isLoading } = useQuery(
    [API_ENDPOINTS.SOLANA_CAMPAIGNS, 'by-project', projectId],
    () => solanaCampaignsClient.findByProjectId(projectId),
    { enabled: !!projectId }
  )

  return {
    campaigns: data ?? [],
    error,
    isLoading,
  }
}

export const useCreateSolanaCampaignMutation = () => {
  const queryClient = useQueryClient()

  return useMutation(
    (input: CreateSolanaCampaignInput) => solanaCampaignsClient.create(input),
    {
      onSuccess: () => {
        toast.success('Campaña Solana creada correctamente')
      },
      onError: (error: any) => {
        const message =
          error?.response?.data?.error?.message ||
          error?.message ||
          'Error al crear la campaña Solana'
        toast.error(message)
      },
      onSettled: () => {
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_CAMPAIGNS])
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_CAMPAIGNS, 'test'])
      },
    }
  )
}

export const useUpdateSolanaCampaignStateMutation = () => {
  const queryClient = useQueryClient()

  return useMutation(
    ({ campaignId, state }: { campaignId: string; state: string }) =>
      solanaCampaignsClient.updateState(campaignId, state),
    {
      onSuccess: () => {
        toast.success('Estado de campaña actualizado correctamente')
      },
      onError: (error: any) => {
        const message =
          error?.response?.data?.error?.message ||
          error?.message ||
          'Error al actualizar el estado'
        toast.error(message)
      },
      onSettled: () => {
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_CAMPAIGNS])
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_CAMPAIGNS, 'test'])
      },
    }
  )
}

export const useLaunchStatusQuery = (campaignId: string) => {
  const { data, error, isLoading, refetch } = useQuery(
    [API_ENDPOINTS.SOLANA_CAMPAIGNS, 'launch-status', campaignId],
    () => solanaCampaignsClient.getLaunchStatus(campaignId),
    { enabled: !!campaignId, refetchOnWindowFocus: false }
  )

  return {
    data,
    error,
    isLoading,
    refetch,
  }
}

export const useLaunchCampaignMutation = () => {
  const queryClient = useQueryClient()

  return useMutation(
    ({ campaignId }: { campaignId: string }) => solanaCampaignsClient.launchCampaign(campaignId),
    {
      onSuccess: (result) => {
        if (result.success) {
          toast.success('Campaña lanzada correctamente')
        } else {
          toast.error(`Error en el lanzamiento: ${result.errors.join(', ')}`)
        }
      },
      onError: (error: any) => {
        const message =
          error?.response?.data?.error?.message ||
          error?.message ||
          'Error al lanzar la campaña'
        toast.error(message)
      },
      onSettled: (_data, _error, variables) => {
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_CAMPAIGNS])
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_CAMPAIGNS, 'launch-status', variables.campaignId])
      },
    }
  )
}

export const useSyncCampaignMutation = () => {
  const queryClient = useQueryClient()

  return useMutation(
    ({ campaignId }: { campaignId: string }) => solanaCampaignsClient.syncCampaign(campaignId),
    {
      onSuccess: (result) => {
        if (result.success) {
          toast.success('Campaña sincronizada correctamente')
        } else {
          toast.error(`Error al sincronizar: ${result.error}`)
        }
      },
      onError: (error: any) => {
        const message =
          error?.response?.data?.error?.message ||
          error?.message ||
          'Error al sincronizar la campaña'
        toast.error(message)
      },
      onSettled: (_data, _error, variables) => {
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_CAMPAIGNS])
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_CAMPAIGNS, 'launch-status', variables.campaignId])
      },
    }
  )
}


export const useDeleteTestCampaignsMutation = () => {
  const queryClient = useQueryClient()

  return useMutation(
    ({ campaignIds, reason }: { campaignIds: string[]; reason: string }) =>
      solanaCampaignsClient.deleteTestCampaigns(campaignIds, reason),
    {
      onSuccess: () => {
        toast.success("Campañas E2E eliminadas correctamente")
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_CAMPAIGNS])
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_CAMPAIGNS, 'test'])
      },
      onError: (error: any) => {
        const message =
          error?.response?.data?.error?.message || error?.message || "Error al eliminar campañas"
        toast.error(message)
      },
      onSettled: () => {
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_CAMPAIGNS])
        queryClient.invalidateQueries([API_ENDPOINTS.SOLANA_CAMPAIGNS, 'test'])
      },
    }
  )
}