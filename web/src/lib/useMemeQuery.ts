'use client'

import { useQuery } from 'react-query'
import { memeClient } from '@/lib/memeClient'

export const useMemeTokenQuery = (symbol: string) => {
  const normalized = (symbol || '').trim().toUpperCase()
  const { data, error, isLoading, refetch } = useQuery(
    ['public/meme-tokens', normalized],
    () => memeClient.getBySymbol(normalized),
    { enabled: normalized.length >= 2, refetchOnWindowFocus: false },
  )

  return { meme: data ?? null, error, isLoading, refetch }
}

export const useMemeListQuery = () => {
  const { data, error, isLoading } = useQuery(['public/meme-tokens'], () =>
    memeClient.list(),
  )

  return { memes: data ?? [], error, isLoading }
}