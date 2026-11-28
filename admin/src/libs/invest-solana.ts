/**
 * Helper to orchestrate the invest flow:
 * 1. Ask the backend to build an unsigned Transaction
 * 2. Have the user sign it with their Phantom wallet
 * 3. Submit the signed transaction to Solana RPC
 * 4. Return the txSignature
 */
import { Connection, PublicKey, Transaction } from '@solana/web3.js'
import { solanaInvestmentsClient, type BuildInvestTxInput } from '@/peticiones/client/solanaInvestments'

const RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com'

/**
 * Build, sign, and submit an invest transaction.
 *
 * @param params - campaignId, investor (publicKey string), amount, tokenMint
 * @param signTransaction - Phantom's signTransaction function from SolanaWalletProvider
 * @returns The on-chain transaction signature (txSignature)
 */
export async function buildAndSendInvestTx(
  params: BuildInvestTxInput,
  signTransaction: (tx: Transaction) => Promise<Transaction | null>,
): Promise<string> {
  // 1. Ask backend to build the unsigned transaction (base64-encoded)
  const { txData } = await solanaInvestmentsClient.buildTx(params)
  if (!txData) {
    throw new Error('Backend returned empty txData')
  }

  // 2. Decode the base64 transaction
  const txBuffer = Buffer.from(txData, 'base64')
  const tx = Transaction.from(txBuffer)

  // 3. User signs with Phantom
  const signedTx = await signTransaction(tx)
  if (!signedTx) {
    throw new Error('User rejected signing or wallet does not support signTransaction')
  }

  // 4. Submit signed transaction to Solana RPC
  const connection = new Connection(RPC_URL, 'confirmed')
  const serialized = signedTx.serialize()
  const txSignature = await connection.sendRawTransaction(serialized, {
    skipPreflight: false,
    preflightCommitment: 'confirmed',
  })

  // 5. Wait for confirmation
  const confirmation = await connection.confirmTransaction({
    signature: txSignature,
    blockhash: tx.recentBlockhash!,
    lastValidBlockHeight: 0, // will be ignored by confirmTransaction v0
  })
  if (confirmation.value.err) {
    throw new Error(`Transaction failed: ${JSON.stringify(confirmation.value.err)}`)
  }

  console.log('[InvestSolana] Transaction confirmed:', txSignature)
  return txSignature
}
