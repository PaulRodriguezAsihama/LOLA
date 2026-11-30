/** USDT has 6 decimals on Solana. */
export const USDT_DECIMALS = 6

export const toMicroUsdt = (usd: number) => Math.round(usd * 10 ** USDT_DECIMALS)

export const microUsdtToUsd = (micro: number) => micro / 10 ** USDT_DECIMALS

/** "$12,500" */
export function formatUsd(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: value >= 100 ? 0 : 2,
  }).format(value)
}

/** "1,000,000,000" */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

/** Compact: "$12.5k", "$60k", "1B" aware for numbers */
export function formatCompact(value: number): string {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value)
}

export function formatPercent(value: number): string {
  return `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(value)}%`
}

export function getCollateralPct(totalCollateral: number, fundingGoal: number | null): number | null {
  if (
    fundingGoal === null ||
    !Number.isFinite(fundingGoal) ||
    fundingGoal <= 0 ||
    !Number.isFinite(totalCollateral) ||
    totalCollateral < 0
  ) {
    return null
  }
  return (totalCollateral / fundingGoal) * 100
}

/** TRIMMED public key -> "AbC…xYz" */
export function shortAddress(address: string, chars = 4): string {
  if (!address) return ''
  return address.length <= chars * 2 + 1
    ? address
    : `${address.slice(0, chars)}…${address.slice(-chars)}`
}

export function timeLeft(targetISO: string | null) {
  if (!targetISO) return null
  const diff = new Date(targetISO).getTime() - Date.now()
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true }
  const days = Math.floor(diff / 86400000)
  const hours = Math.floor((diff % 86400000) / 3600000)
  const minutes = Math.floor((diff % 3600000) / 60000)
  const seconds = Math.floor((diff % 60000) / 1000)
  return { days, hours, minutes, seconds, expired: false }
}

export function asRecord(v: unknown): Record<string, unknown> | null {
  if (v && typeof v === 'object' && !Array.isArray(v)) return v as Record<string, unknown>
  return null
}

export function str(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v : null
}

export function num(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)))
    return Number(v)
  return null
}