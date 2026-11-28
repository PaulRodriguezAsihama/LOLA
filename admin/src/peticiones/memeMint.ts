import {Connection, Keypair, Transaction} from '@solana/web3.js'
import {memeClient} from './client/meme'

const DEVNET_RPC = 'https://api.devnet.solana.com'
const MAX_BLOCKHASH_RETRIES = 2
const PHANTOM_APPROVAL_TIMEOUT_MS = 55000 // ~55s para dejar margen antes de expiración

/** Resolve the Phantom provider regardless of which injection style it used. */
function getPhantomProvider(): any {
  if (typeof window === 'undefined') return null
  const phantom = (window as any).phantom?.solana
  if (phantom) return phantom
  const injected = (window as any).solana
  if (injected?.isPhantom) return injected
  const fromProviders = injected?.providers?.find((p: any) => p?.isPhantom)
  if (fromProviders) return fromProviders
  return injected ?? null
}

/**
 * Create the real SPL mint for a memecoin.
 *
 * The mint keypair is generated HERE, in the browser, and never leaves it: only
 * the public key is sent to the backend. The backend returns an unsigned
 * transaction which Phantom signs and submits, so neither the admin nor the
 * server depends on a stored private key.
 */
export async function createMemeMint(options: {
  projectId: string
  authority: string
  decimals: number
  /** Supply in whole tokens; converted to smallest units with bigint. */
  supply: number
  rpcUrl?: string
  onProgress?: (message: string) => void
}): Promise<{mint: string; txSignature: string}> {
  const {projectId, authority, decimals, supply} = options
  const onProgress = options.onProgress ?? (() => undefined)
  const rpcUrl = options.rpcUrl ?? DEVNET_RPC

  const provider = getPhantomProvider()
  if (!provider) {
    throw new Error('No se detectó Phantom. Instálala para crear el token.')
  }

  onProgress('Obteniendo cuenta de Phantom…')

  // Solicitamos la cuenta actual a Phantom (fuerza selector aunque haya cuenta trusted)
  const resp = await provider.connect({ onlyIfTrusted: false })
  const liveAddress = resp.publicKey.toString()

  if (liveAddress !== authority) {
    throw new Error(
      `Phantom tiene seleccionada la cuenta ${liveAddress}, pero la autoridad del proyecto es ${authority}. ` +
        `Cambia de cuenta en Phantom a ${authority} y reintenta.`
    )
  }

  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 9) {
    throw new Error('Los decimales deben ser un entero entre 0 y 9.')
  }

  onProgress('Generando el keypair del token…')

  // Generated in memory only. The secret key is never sent anywhere.
  const mintKeypair = Keypair.generate()
  const mintAddress = mintKeypair.publicKey.toBase58()

  const supplyRaw = toRawSupply(supply, decimals)

  onProgress('Preparando la transacción…')
  const {txData} = await memeClient.buildMintTx(projectId, {
    mintAddress,
    authority: liveAddress,
    decimals,
    supplyRaw,
  })

  // Helper: obtener blockhash fresco, firmar y enviar
  const attemptSend = async (connection: Connection, attempt: number): Promise<string> => {
    // 1. Obtener blockhash fresco del mismo RPC que enviará
    const {blockhash, lastValidBlockHeight} = await connection.getLatestBlockhash('confirmed')

    // 2. Deserializar y setear blockhash fresco
    const transaction = Transaction.from(base64ToBytes(txData))
    transaction.recentBlockhash = blockhash
    transaction.lastValidBlockHeight = lastValidBlockHeight

    // 3. Firmar con mint keypair ANTES de Phantom (el mensaje cambia con blockhash)
    transaction.partialSign(mintKeypair)

    // 4. Aviso de tiempo límite para Phantom
    onProgress(`Firmando la transacción… (aprueba en Phantom antes de ~${Math.round(PHANTOM_APPROVAL_TIMEOUT_MS / 1000)}s)`)

    // 5. Phantom firma
    const signed = await provider.signTransaction(transaction)
    if (!signed?.signature) {
      throw new Error('La wallet no firmó la transacción.')
    }

    // 6. Enviar con preflight y reintentos
    onProgress('Enviando a Solana…')
    const txSignature = await connection.sendRawTransaction(signed.serialize(), {
      skipPreflight: false,
      preflightCommitment: 'confirmed',
      maxRetries: 3,
    })

    // 7. Confirmar usando estrategia por altura de bloque (más robusta que por firma)
    onProgress('Confirmando en la red…')
    const confirmation = await connection.confirmTransaction(
      {signature: txSignature, blockhash, lastValidBlockHeight},
      'confirmed'
    )
    if (confirmation.value.err) {
      throw new Error(`La transacción falló en la red: ${confirmation.value.err}`)
    }

    return txSignature
  }

  const connection = new Connection(rpcUrl, 'confirmed')
  let lastError: Error | null = null

  for (let attempt = 0; attempt <= MAX_BLOCKHASH_RETRIES; attempt++) {
    try {
      const txSignature = await attemptSend(connection, attempt)
      onProgress('Registrando el token…')
      await memeClient.confirmMint(projectId, {
        mint: mintAddress,
        txSignature,
        mintAuthority: liveAddress,
      })
      return {mint: mintAddress, txSignature}
    } catch (err: any) {
      lastError = err
      const msg = err?.message ?? String(err)
      const isBlockhashExpired = /Blockhash not found|blockhash/i.test(msg)
      const isTransactionExpired = /TransactionExpired|block height exceeded|lastValidBlockHeight/i.test(msg)

      if ((isBlockhashExpired || isTransactionExpired) && attempt < MAX_BLOCKHASH_RETRIES) {
        onProgress(`Blockhash expirado, reintentando (${attempt + 1}/${MAX_BLOCKHASH_RETRIES})…`)
        // Pequeña pausa para dejar avanzar la red
        await new Promise(r => setTimeout(r, 1000))
        continue
      }
      throw err
    }
  }

  throw lastError ?? new Error('No se pudo crear el token tras reintentos')
}

/**
 * Convert whole-token supply into base units using bigint, so large supplies
 * never lose precision through float rounding.
 */
export function toRawSupply(supply: number, decimals: number): string {
  if (!Number.isFinite(supply) || supply <= 0) {
    throw new Error('El supply debe ser mayor que 0.')
  }
  // Split into integer and fractional part before scaling.
  const whole = Math.trunc(supply)
  const fraction = supply - whole
  const factor = 10n ** BigInt(decimals)

  let raw = BigInt(whole) * factor
  if (decimals > 0 && fraction > 0) {
    const scaledFraction = BigInt(Math.round(fraction * 10 ** decimals))
    raw += scaledFraction
  }
  return raw.toString()
}

function base64ToBytes(base64: string): Uint8Array {
  if (typeof window === 'undefined') {
    return new Uint8Array(Buffer.from(base64, 'base64'))
  }
  const binary = window.atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}