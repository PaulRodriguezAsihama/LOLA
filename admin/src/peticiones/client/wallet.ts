import { HttpClient } from './http'

export interface ChallengeResponse {
  challenge: string
  nonce: string
}

export interface WalletLoginResponse {
  token: string
}

export const walletClient = {
  /** Request a challenge message to sign with the wallet */
  requestChallenge(walletAddress: string): Promise<ChallengeResponse> {
    return HttpClient.post('/wallet/challenge', { walletAddress })
  },

  /** Submit signed challenge to obtain a JWT */
  loginWithWallet(
    walletAddress: string,
    signature: number[],
    nonce: string,
  ): Promise<WalletLoginResponse> {
    return HttpClient.post('/wallet/login', {
      walletAddress,
      signature,
      nonce,
    })
  },
}
