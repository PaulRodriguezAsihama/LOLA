import { useMutation } from 'react-query'
import { walletClient, type ChallengeResponse, type WalletLoginResponse } from './client/wallet'

/**
 * Hook to request a challenge message for wallet authentication.
 */
export function useWalletChallenge() {
  return useMutation<ChallengeResponse, Error, { walletAddress: string }>(
    ({ walletAddress }) => walletClient.requestChallenge(walletAddress),
  )
}

/**
 * Hook to login/register with a Solana wallet signature.
 */
export function useWalletLogin() {
  return useMutation<
    WalletLoginResponse,
    Error,
    { walletAddress: string; signature: number[]; nonce: string }
  >(
    ({ walletAddress, signature, nonce }) =>
      walletClient.loginWithWallet(walletAddress, signature, nonce),
  )
}
