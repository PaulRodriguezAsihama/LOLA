> Documento histórico de la migración. Describe componentes del proyecto anterior y decisiones de esa etapa. Para iniciar el fork actual, consulta el [README](../README.md).

# CattleToken Admin Frontend - Análisis Exploración

## Stack & Arquitectura
- **Framework**: Next.js 14 + React 18.3 
- **UI**: Material-UI (MUI) 5.16
- **State**: Redux Toolkit 2.2
- **Forms**: React Hook Form 7.5
- **API Client**: Axios (custom HTTP interceptors, JWT auth)
- **Web3**: ethers 6.13.5 + web3 4.16 (dual library setup)
- **Wallet**: MetaMask integration (client-side only)
- **Auth**: Firebase 11 + Google OAuth + JWT tokens
- **Tables**: TanStack React Table 8.19

## Estructura Frontend
```
admin/
├── src/
│   ├── app/ → Next.js App Router (dashboard, login, proyectos, etc.)
│   ├── views/apps/ → Feature modules:
│   │   ├── proyectos/ → Project CRUD + wizard (4-step stepper)
│   │   ├── recaudaciones/ → Fundraising statistics
│   │   ├── usuarios/ → User management
│   │   ├── noticiastoken/ → Token news
│   ├── peticiones/ → API clients (CRUD + custom queries)
│   │   ├── client/campaigns.ts → Campaign API
│   │   ├── client/projects.ts → Project API
│   │   ├── client/http.ts → Axios instance + JWT interceptor
│   ├── @core/utils/contracts/ → Smart contract ABIs:
│   │   ├── erc20.json
│   │   ├── base-campaign.json
│   │   ├── temporal-campaign.json
│   ├── components/dialogs/ → Web3 transaction dialogs
│   │   ├── depositar-garantia/ (deposit collateral)
│   │   ├── depositar-ganancia/ (deposit profit)
│   │   ├── bloquear-billetera/ (block wallet categories)
│   │   ├── bloqueo-de-billetera/ (wallet lockup)
│   ├── firebase_providers/ → Firebase auth (Google sign-in)
│   └── redux-store/ → Global state
```

## Flujos de Usuario - Tokenización

### 1. Proyecto (Project Management)
- **Step 1**: Información de empresa (channels, locations, description)
- **Step 2**: Detalles proyecto (header, descripción, video, audits, color palette, fonts)
- **Step 3**: Token + Campaña (token name/ticker/supply/price + fundraising goals)
- **Step 4**: Fechas ICO + Tags

**Datos capturados en DB**:
- Project: headerTitle, descrTitle, tags, isPermanent, state (draft/inPostRequest/active)
- Token: name, ticker, supply, price, decimals
- Campaign: fundraisingGoal, minFundraisingGoal, warranty, paymentDateRange, startDate, endDate

### 2. Campaña (Campaign Execution)
- Backend API gestiona estados: active/inactive/completed/cancelled
- Frontend muestra stats: startDate, totalRaised, potosiPrice, contractAddress
- Dos tipos: TemporalCampaign (payment schedule) + BaseCampaign (periodic payments)

### 3. Inversores (Investor Management)
- API endpoint: `/campaigns/{slug}/investors`
- Datos: investDate, investAmount, estado inversión
- Listado en dashboard: `dashboards/inversores/[slug]/[action]`

### 4. Recaudaciones (Fundraising Stats)
- Dashboard: `dashboards/recaudaciones`
- Stats query: useCampaignStatsQuery({ slug, startDate, endDate })
- Visualización: gráficos, progreso de meta
- Edición de datos de campaña via PATCH

## Acoplamiento EVM/Web3 Actual

### Conexión Wallet
- **Solo MetaMask**: `window.ethereum` + ethers.BrowserProvider
- **Flujo**:
  1. Provider = new ethers.BrowserProvider(window.ethereum)
  2. Requester permisos: provider.send('eth_requestAccounts', [])
  3. Get signer: await provider.getSigner()
  4. Validar dirección == NEXT_PUBLIC_SIGNER_ADDRESS (owner only)

### Transacciones Smart Contract
- **Patrón común** (see depositar-garantia):
  ```
  1. Approve ERC20 token (USDT/LINK)
  2. Call contract method (depositCollateral, depositIncome, etc.)
  3. Wait tx confirmation
  ```

- **Contratos usados**:
  - TemporalCampaign: addPaymentSchedules, depositCollateral, calculateEarnings
  - BaseCampaign: invest, depositCollateral, depositIncome

- **Validaciones on-chain**:
  - LINK token balance >= 0.025
  - ETH balance >= 0.01
  - Dirección = signer_address

### Env Vars (Web3)
```
NEXT_PUBLIC_SIGNER_ADDRESS → owner wallet
NEXT_PUBLIC_LINK_TOKEN → Chainlink token
NEXT_PUBLIC_USDT_TOKEN → USDT token
NEXT_PUBLIC_POTOSI_TOKEN → ? (commented out)
NEXT_PUBLIC_REST_API_ENDPOINT → Backend API
```

### Deuda Técnica Identificada

1. **Dual ethers + web3**: Solo ethers se usa. web3 4.16 no aparece en código
2. **Validaciones hardcodeadas**: LINK/ETH mínimos en verifyWallet.tsx (no configurable)
3. **Error handling pobre**: catch blocks imprimen todo el error object sin sanitizar
4. **Timezone issues**: Fechas UTC mencionadas pero no validadas en UI
5. **No RPC error handling**: No retry logic, no fallback providers
6. **Contrato ABIs en FE**: Mantenibilidad - si ABI cambia, need frontend update
7. **Single signer model**: Solo owner puede hacer transacciones (no delegación)
8. **MetaMask hardcoded**: Sin fallback a otras wallets o RPC providers
9. **No transaction history**: No se almacena tx hashes en DB
10. **No gas estimation**: No muestra gas fees antes de firmar

### Potenciales Riesgos
- **Wallet validation only at login**: Si wallet cambia, no revaldida en transacciones
- **USDT decimals hardcoded (6)**: Cambio de token requiere cambio de código
- **No signature validation**: No se valida firma en backend
- **Token allowance**: approve() sobrescribe allowance (security: usar safeApprove o safeIncreaseAllowance)
