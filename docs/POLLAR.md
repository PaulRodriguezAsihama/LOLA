# Pollar: comprar sin Phantom

La web pública (`web/`) acepta dos billeteras para invertir en una memecoin:

- **Phantom**, como antes.
- **Pollar**: el usuario entra con email o Google y Pollar le crea una billetera Solana. No
  tiene que instalar nada ni guardar una frase semilla.

Pollar es opcional. Sin `NEXT_PUBLIC_POLLAR_API_KEY`, la web solo muestra Phantom.

## Cómo funciona la compra

1. El backend arma la transacción de inversión, igual que para Phantom
   (`POST /public/meme-tokens/{symbol}/build-tx`, con la dirección Solana de Pollar como
   `investor`).
2. La web toma las instrucciones de esa transacción (`setup_investor` si hace falta, e
   `invest`) y las envía con `pollar.solana.callProgram({ instructions })`. Pollar arma su
   propia transacción, muestra su modal de confirmación, firma y la envía.
3. La web espera la confirmación en devnet y registra la inversión con
   `POST /public/meme-tokens/{symbol}/invest`. El backend la verifica on-chain como con Phantom.

`callProgram` existe desde `@pollar/core` **0.12.1-rc.32** y no está en la 0.12.0 estable. Por
eso `web/package.json` fija `@pollar/core` y `@pollar/react` en esa versión exacta: las dos
tienen que coincidir.

El código está en `web/src/contexts/PollarWalletProvider.tsx`, `web/src/hooks/useWallet.ts` y
`web/src/components/BuyCard.tsx`.

## Configuración en dashboard.pollar.xyz (una vez)

Una persona del equipo crea la app en el dashboard con su cuenta. La app tiene que estar en
**Test mode**, que usa devnet.

1. **API key**: en *Developers > API keys*, copiar la clave publicable `pub_testnet_...`. Esta
   clave se puede publicar; la secreta (`sec_...`) no se usa en la web.
2. **Websites**: en *Developers > Websites > Allowed origins*, agregar cada origen donde corre
   la web. Sin esto, el navegador bloquea las llamadas a Pollar por CORS:
   - `http://localhost:3001`
   - el dominio público de Vercel, por ejemplo `https://lola-lola-8a99.vercel.app`
3. **Login con Google** (opcional): en *Allowed redirect URIs*, agregar los mismos orígenes. El
   login por email no lo necesita.
4. **Cadena**: en *Wallets > Settings > Enabled chains*, activar **Solana** y dejarla primera.
5. **Programa**: en *Wallets > Solana programs*, permitir el programa `cattle_platform`:
   `BahSaXBBax99awaWDW9TibDLMUf9xwVU3rPpRmg7uFsR`. Si hay un límite de gasto por llamada, tiene
   que alcanzar el monto que se quiere invertir.
6. **SOL inicial**: `setup_investor` crea tres cuentas que paga el inversor (unos 0,01 SOL de
   renta). Hay que configurar un saldo inicial de SOL en *Starting balance*, o el usuario carga
   SOL de devnet desde el modal "Ver saldo".

## Configuración del deploy

En Vercel (o en `web/.env.local`):

```bash
NEXT_PUBLIC_POLLAR_API_KEY="pub_testnet_..."
```

Es una variable `NEXT_PUBLIC_`: se fija al compilar, así que hay que **volver a desplegar**
después de cargarla. El `Dockerfile` de la web también la acepta como `ARG`.

## La memecoin tiene que cobrar en USDC de Circle

La billetera de Pollar paga con el token de pago de la campaña (`collateralMint`). En devnet,
Pollar y el faucet de Circle dan **USDC de Circle**:

```
4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU
```

Para la demo, al lanzar la memecoin en el admin (asistente de memecoins), hay que poner ese mint
en **Collateral mint (USDT)**. Una campaña lanzada con otro mint no puede recibir pagos desde
Pollar, porque la billetera no tiene ese token.

Para cargar saldo de prueba: el botón **Ver saldo de mi billetera Pollar** abre el modal de
Pollar, que en devnet enlaza los faucets de SOL y de USDC de Circle (faucet.circle.com, red
Solana Devnet).

## Qué se probó y qué falta

Se probó en local, con un backend simulado:

- la web compila con y sin la clave;
- el botón **Entrar con email o Google** aparece solo con la clave;
- el modal de Pollar abre en español y por encima del header.

**Falta probar la compra completa**, que necesita la clave real, el dashboard configurado y una
campaña activa en USDC de Circle. Con una clave falsa, Pollar rechaza el origen por CORS, que es
justamente el paso 2 de arriba.
