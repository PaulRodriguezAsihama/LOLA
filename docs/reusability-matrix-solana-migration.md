> Documento histórico de la migración. Describe componentes del proyecto anterior y decisiones de esa etapa. Para iniciar el fork actual, consulta el [README](../README.md).

# Matriz de Reutilización: CattleToken EVM → Solana

## RESUMEN EJECUTIVO
La migración a Solana requiere reescritura total de contratos (Solidity → Anchor/Rust) y adaptación del backend (ethers.js → Solana Web3.js). Sin embargo, **70% de la lógica de negocio, modelos de datos y flujos de frontend se reutilizan directamente** con cambios mecánicos. La arquitectura de 3 capas (Frontend/Backend/Blockchain) se preserva.

---

## 1. REUTILIZAR CONCEPTUALMENTE (Lógica de negocio pura)

### 1.1 Modelos de Datos (Backend/Admin)
**Reutilización: 90% del schema**

| Entidad | Campos | Reutilizar | Notas |
|---------|--------|-----------|-------|
| **Project** | id, name, symbol, tokenSupply, metadata, status | ✅ 100% | En Solana: mint PDA reemplaza tokenAddress. Metadata en Metaplex. |
| **Campaign** | name, description, startDate, endDate, minAmount, targetAmount, state | ✅ 95% | Estados se mantienen: DRAFT, ACTIVE, FAILED, CANCELLED, SETTLED. En Solana: Campaign PDA. |
| **Investor** | investorAddress, campaignId, amountInvested, timestamp | ✅ 100% | Mapa inversor → inversión se mantiene. En Solana: Investor PDA. |
| **Payment** | paymentDate, ratio (capital%), profitability%, isPaid | ✅ 95% | Estructura se mantiene. En Solana: Schedule PDA dentro de campaign. |
| **PeriodicPayment** | startDate, periodNum, profitability | ✅ 100% | Lógica de cálculos se reutiliza. |
| **Token** | name, ticker, supply, price, decimals | ✅ 95% | Token-2022 en lugar de ERC20, decimals estándar 6 en Solana. |

**Archivos concretos:**
- Backend: [models/project.model.ts](backend/src/models/project.model.ts), [models/campaign.model.ts](backend/src/models/campaign.model.ts), [models/payment.model.ts](backend/src/models/payment.model.ts)
- Admin: [types/types.ts](admin/src/types/types.ts) líneas 51-96 (Token, Campaign, Payment interfaces)

---

### 1.2 Lógica de Campañas
**Reutilización: 85% del flujo**

| Aspecto | Actual (EVM) | Solana | Reutilizable |
|---------|-------------|--------|------------|
| Ciclo de campaña | NOT_STARTED → ACTIVE → MIN_REACHED → TARGET_REACHED → SETTLED/FAILED | Idéntico | ✅ Máquina de estados |
| Depósito colateral | USDT en vault ERC20 | USDT (SPL) en vault Solana | ✅ Concepto, cambio mecánico |
| Inversión | approve + invest (ERC20) | approve + invest (SPL) | ✅ Patrón idéntico |
| Cálculo retorno | ratio × inversión | Fórmula idéntica | ✅ Matemáticas reutilizables |
| Liquidación | Calcular earnings, distribuir tokens | Idéntico flujo | ✅ Lógica de negocio |
| Cancelación | Devolver USDT + tokens | Idéntico flujo | ✅ Validaciones |

**Archivos concretos:**
- Contratos: [contracts/src/campaign/BaseCampaign.sol](contracts/src/campaign/BaseCampaign.sol) (líneas 1-130 con enums CampaignState, ProjectType)
- Contratos: [contracts/src/campaign/TemporalCampaign.sol](contracts/src/campaign/TemporalCampaign.sol) (struct PaymentSchedule)
- Backend: [services/campaign-contract.service.ts](backend/src/services/campaign-contract.service.ts) (tipos CampaignData, PaymentData)

---

### 1.3 Validaciones de Estado
**Reutilización: 100% de la lógica**

```solidity
// EVM (Solidity)
enum CampaignState { NOT_STARTED, ACTIVE, MIN_REACHED, TARGET_REACHED, FAILED, CANCELLED }

// Solana (Anchor) - MISMA LÓGICA
pub enum CampaignState {
    NotStarted,
    Active,
    MinReached,
    TargetReached,
    Failed,
    Cancelled,
}
```

Las validaciones de:
- No invertir después de deadline
- No revertir si es exitosa
- No liquidar si no hay deadline alcanzado

...son **100% reutilizables** con traducción directa a Rust.

---

### 1.4 Autoridades y Permisos
**Reutilización: 70% del modelo**

| Permiso | EVM | Solana | Reutilizable |
|---------|-----|--------|------------|
| Crear proyecto | onlyOwner | ProgramAuthority o Multisig PDA | ✅ Concepto, cambio de verificación |
| Crear campaña | onlyOwner | ProgramAuthority | ✅ Concepto, cambio de verificación |
| Depositar colateral | onlyOwner | ProgramAuthority | ✅ Concepto |
| Liquidar retorno | onlyOwner | ProgramAuthority | ✅ Concepto |
| Reversiones | Genéricas | Anchor constraints | ✅ Mismos casos, nueva sintaxis |

**Patrón clave:** El modelo de **autoridades basadas en rol** se mantiene, solo cambia cómo se verifican (Solidity modifier → Anchor `#[require]` constraint).

**Archivos concretos:**
- Backend: [authorization.ts](backend/src/authorization.ts) (guardar lógica de roles JWT)
- Backend: [middlewares/](backend/src/middlewares/) (mantener validación de JWT, agregar validación de firma Solana)

---

## 2. ADAPTAR (Cambio mecánico, lógica similar)

### 2.1 Servicios de Blockchain
**Reutilización: 30% del código, 100% de la arquitectura**

**Actual (EVM):**
- [services/contract.service.ts](backend/src/services/contract.service.ts): Base con Alchemy + ethers.js
- [services/project-contract.service.ts](backend/src/services/project-contract.service.ts): Operaciones de proyecto
- [services/campaign-contract.service.ts](backend/src/services/campaign-contract.service.ts): Operaciones de campaña
- [services/wallet-contract.service.ts](backend/src/services/wallet-contract.service.ts): Token approvals

**Adaptación para Solana:**
```
backend/src/services/
├── solana-contract.service.ts       [ADAPTACIÓN DE contract.service.ts]
│   └── Reemplaza: Alchemy → Solana Web3.js
│   └── Reemplaza: ethers.Wallet → Solana Keypair
│   └── Métodos reutilizables: dateToUnixSeconds(), handleTransactionError()
├── solana-project.service.ts        [ADAPTACIÓN DE project-contract.service.ts]
│   └── createProject() → createProjectPDA()
│   └── getProjectToken() → deriveProgramAddress()
├── solana-campaign.service.ts       [ADAPTACIÓN DE campaign-contract.service.ts]
│   └── createCampaign() → createCampaignPDA()
│   └── initializeTemporalCampaign() → Idéntica lógica, sintaxis Rust
├── solana-investor.service.ts       [NUEVO para Investor PDAs]
└── solana-indexer.service.ts        [NUEVO para sincronización con indexador]
```

**Patrones a reutilizar:**
- Inyección de dependencias (mantener @inject de LoopBack)
- Manejo de errores (adaptar try-catch a Solana exceptions)
- Logging de transacciones
- Configuración por ambiente (testnet/mainnet)

**Cambios mecánicos:**
```typescript
// ANTES (ethers.js)
const tx = await contract.createProject(name, symbol, supply);
await tx.wait();

// DESPUÉS (Solana Web3.js + Anchor)
const tx = await program.methods
  .createProject(name, symbol, supply)
  .accounts({ project: projectPDA, authority: signerKeypair })
  .signers([signerKeypair])
  .rpc();
await connection.confirmTransaction(tx);
```

---

### 2.2 Modelos de Base de Datos (PostgreSQL)
**Reutilización: 95% del schema**

**Cambios mínimos necesarios:**
```sql
-- AGREGAR columnas para Solana
ALTER TABLE projects ADD COLUMN mint_address VARCHAR(88);         -- SPL Mint
ALTER TABLE projects ADD COLUMN metadata_uri TEXT;                -- Metaplex URI
ALTER TABLE projects ADD COLUMN program_derived_address VARCHAR(88); -- Project PDA

-- CONSERVAR existentes (uso actual)
-- - headerTitle, description, tokenAddress → mapea a PDA
-- - createdAt, updatedAt, state (draft/active/...)

-- CAMPAÑA
ALTER TABLE campaigns ADD COLUMN campaign_pda VARCHAR(88);
ALTER TABLE campaigns ADD COLUMN vault_mint_address VARCHAR(88);  -- Colateral vault

-- INVERSOR
ALTER TABLE investors ADD COLUMN investor_pda VARCHAR(88);
ALTER TABLE investors ADD COLUMN investor_token_account VARCHAR(88); -- ATA de inversor

-- PAGO
-- No requiere cambios, timestamps y ratios son agnósticos
```

**Mapeo conceptual:**
| EVM | Solana | Campo DB |
|-----|--------|----------|
| contractAddress | program_derived_address | projects.program_derived_address |
| project.projectToken (ERC20) | mint_address (SPL) | projects.mint_address |
| investor address | investor_pda | investors.investor_pda |
| token balance | investor_token_account | investors.investor_token_account |

---

### 2.3 Controladores y Endpoints API
**Reutilización: 80% de endpoints**

**Archivos concretos:**
- [controllers/project.controller.ts](backend/src/controllers/project.controller.ts)
- [controllers/campaign.controller.ts](backend/src/controllers/campaign.controller.ts)
- [controllers/payment.controller.ts](backend/src/controllers/payment.controller.ts)

**Cambios en lógica interna, endpoints iguales:**
```typescript
// POST /projects (MISMO ENDPOINT)
export async createProject(
  @requestBody() project: Omit<Project, 'id'>,
) {
  // ANTES: await this.projectContractService.createProject(...)
  // DESPUÉS: await this.solanaProjectService.createProject(...)
  // Respuesta es igual
}

// GET /projects/:id (SIN CAMBIOS)
// PATCH /campaigns/:id (SIN CAMBIOS)
```

**Cambios adaptativos:**
- Agregar endpoint: `GET /projects/:id/onchain-state` (consultar PDA directamente)
- Agregar endpoint: `POST /campaigns/:id/sync` (sincronizar desde indexador)
- Cambiar: `getProjectToken()` → devolver mint address en lugar de contract address

---

### 2.4 Tipos TypeScript (Admin + Backend)
**Reutilización: 90% de interfaces**

**Frontend ([admin/src/types/types.ts](admin/src/types/types.ts)):**
```typescript
// MANTENER como está
export interface Token {
  name: string;
  ticker: string;
  supply: number;
  price: number;
  decimalAmount: number;  // 6 para Solana SPL
  burnable: boolean;
}

export interface Campaigns {
  name: string;
  description: string;
  tokenSupply: number;
  // ... resto igual
}

// AGREGAR para Solana
export interface SolanaMintMetadata {
  uri: string;        // Metaplex JSON URI
  image: string;      // URL de logo
  symbol: string;     // Token símbolo Solana
}
```

**Backend types:**
- Crear: `src/types/solana.types.ts` con interfaces específicas de Solana
- Mantener: Todos los tipos actuales en `src/types/general.ts`

---

### 2.5 Autenticación y Autorización
**Reutilización: 60% del código**

**Mantener:**
- [authorization.ts](backend/src/authorization.ts): Lógica de roles (SUPER, ADM, USER)
- [services/custom-jwt.service.ts](backend/src/services/custom-jwt.service.ts): JWT generation
- Validación de permiso por role en controladores

**Adaptar:**
- Agregar validación de firma Solana: verificar que el usuario que hace la transacción es quien dice ser
- Reemplazar: AWS Secrets Manager (private keys) → Solana Multisig PDA

```typescript
// NUEVO: Middleware para validar firma Solana
export async function verifySolanaSignature(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const message = req.body.message;
  const signature = req.headers['solana-signature'];
  const wallet = req.headers['wallet'];
  
  const isValid = nacl.sign.detached.verify(
    Buffer.from(message),
    Buffer.from(signature, 'base64'),
    Buffer.from(wallet, 'base64')
  );
  if (!isValid) throw new UnauthorizedError('Invalid signature');
  next();
}
```

---

### 2.6 Frontend: Componentes y Flujos
**Reutilización: 85% de UI**

**Mantener (100%):**
- Layouts ([admin/src/@layouts/](admin/src/@layouts/))
- Componentes CRUD ([admin/src/views/apps/proyectos/](admin/src/views/apps/proyectos/))
- Formularios ([admin/src/components/](admin/src/components/))
- Redux store ([admin/src/redux-store/](admin/src/redux-store/))

**Adaptar:**
- [admin/src/components/dialogs/depositar-garantia/](admin/src/components/dialogs/depositar-garantia/): Cambiar approve(ERC20) → approve(SPL)
- [admin/src/components/dialogs/](admin/src/components/dialogs/): Cambiar de MetaMask → Solana Wallet Adapter
- [admin/src/firebase_providers/](admin/src/firebase_providers/): Mantener Firebase, agregar verificación de firma Solana

**Cambio concreto de wallets:**
```typescript
// ANTES
import { BrowserProvider } from 'ethers';
const provider = new BrowserProvider(window.ethereum);
const signer = await provider.getSigner();

// DESPUÉS
import { useWallet } from '@solana/wallet-adapter-react';
import { useConnection } from '@solana/wallet-adapter-react';
const { wallet, publicKey, signTransaction } = useWallet();
```

---

## 3. REESCRIBIR COMPLETAMENTE

### 3.1 Contratos Smart (Solidity → Rust/Anchor)
**Reutilización: 0% del código, 100% de la arquitectura conceptual**

| Contrato Actual | Programa Solana | Archivos |
|-----------------|-----------------|----------|
| ProjectFactory.sol | ProjectManager program | `programs/project_manager/src/lib.rs` |
| Project.sol | (integrado en ProjectManager) | - |
| ProjectToken.sol | Token-2022 mint + Metaplex | `programs/token_manager/src/lib.rs` |
| BaseCampaign.sol | CampaignManager program | `programs/campaign_manager/src/lib.rs` |
| TemporalCampaign.sol | (states dentro de CampaignManager) | - |
| EquityCampaign.sol | (states dentro de CampaignManager) | - |

**Cambios estructurales:**
- **De:** Factory + Implementation contracts (EVM pattern)
- **A:** Monolithic Program con PDAs (Solana pattern)
- **De:** Events emitidos en logs
- **A:** Program-derived events + Indexer para sincronización

**Ejemplo de traducción (Crear Proyecto):**

```solidity
// Solidity (EVM)
contract ProjectFactory {
  function createProject(string name, string symbol, uint totalSupply) 
    external onlyOwner returns (address) {
    Project newProject = new Project(name, symbol, totalSupply, ...);
    projects.push(address(newProject));
    emit ProjectDeployed(address(newProject));
  }
}
```

```rust
// Rust/Anchor (Solana)
#[program]
pub mod project_manager {
  pub fn create_project(
    ctx: Context<CreateProject>,
    name: String,
    symbol: String,
    total_supply: u64,
  ) -> Result<()> {
    let project = &mut ctx.accounts.project;
    project.name = name;
    project.symbol = symbol;
    project.total_supply = total_supply;
    project.bump = ctx.bumps.project;
    
    emit!(ProjectDeployed {
      project: project.key(),
      authority: ctx.accounts.authority.key(),
    });
    Ok(())
  }
}
```

---

### 3.2 Wallet Integration (MetaMask → Solana Wallet Adapter)
**Reutilización: 0% del código**

**Actual:**
```typescript
// admin/src/@core/utils/contracts/verifyWallet.tsx
const provider = new ethers.BrowserProvider(window.ethereum);
await provider.send('eth_requestAccounts', []);
const signer = await provider.getSigner();
const address = await signer.getAddress();
```

**Nuevo (Solana):**
```typescript
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { ConnectionProvider, WalletProvider, useConnection, useWallet } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';

// App wrapper
<ConnectionProvider endpoint={rpcEndpoint}>
  <WalletProvider wallets={wallets} autoConnect>
    <WalletModalProvider>
      <YourApp />
    </WalletModalProvider>
  </WalletProvider>
</ConnectionProvider>

// En componente
const { wallet, publicKey, signTransaction } = useWallet();
if (!wallet) { /* mostrar modal */ }
```

---

### 3.3 Gestión de Claves Privadas
**Reutilización: 0% del código, 10% de la arquitectura**

| Aspecto | EVM | Solana | Impacto |
|--------|-----|--------|--------|
| Almacenamiento | AWS Secrets Manager | Multisig PDA o Keypair segura | ✅ Reutilizar AWS, agregar derivación PDA |
| Retrieval | Per transaction (no ideal) | Multisig Anchor constraint + threshold | ✅ Mejor modelo |
| Signing | Signer único (privado) | Multisig (N-of-M signers) | ✅ Seguridad mejorada |

**Patrón nuevo:**
```rust
// Solana Multisig para operaciones críticas
#[derive(Accounts)]
pub struct AdminAction<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    
    #[account(
        seeds = [b"multisig"],
        bump = multisig.bump,
    )]
    pub multisig: Account<'info, Multisig>,
    
    // Requiere N-of-M signaturas verificadas
}
```

---

### 3.4 Indexación y Sincronización (Alchemy → Indexer)
**Reutilización: 0% del código, 20% del concepto**

**EVM (Actual):**
- RPC: Alchemy API
- Event parsing: Manual desde transaction receipts
- State sync: Backend llama contract methods

**Solana (Nuevo):**
- RPC: Helius, Magic Eden, o Solana RPC pública
- Indexación: Bankrun (para testing) o Blockscout (para mainnet)
- State sync: Indexer escucha program events y actualiza DB

```typescript
// NUEVO: Listener para events del programa
connection.onProgramAccountChange(
  programId,
  (accountInfo, slot) => {
    const campaign = CampaignState.deserialize(accountInfo.data);
    db.campaigns.update(campaign.id, campaign);
  }
);
```

---

## 4. PATRONES ARQUITECTÓNICOS CLAVE A PRESERVAR

### 4.1 Relaciones de Datos (1-to-many)
```
Project (1) ──→ (many) Campaign
            ──→ (many) Token (1 token por proyecto)

Campaign (1) ──→ (many) Investor (through Investment junction)
          ──→ (many) Payment (Schedule)
          
Investor (1) ──→ (many) Investment (amount por campaign)
         ──→ (many) Claim (pago recibido)
```

**En Solana:**
```
ProjectPDA (1) ──→ (many) CampaignPDA
             ──→ (1) MintPDA

CampaignPDA (1) ──→ (many) InvestorPDA
            ──→ (many) SchedulePDA (pagos)

InvestorPDA (1) ──→ (1) TokenAccount (ATA para saldo)
```

**Reutilización:** 100% del modelo conceptual, cambio mecánico de dirección de relación.

---

### 4.2 Estado de Máquina de Campaña
```
NOT_STARTED → ACTIVE → [MIN_REACHED] → [TARGET_REACHED] → SETTLED
                         ↓
                      FAILED → CANCELLED
```

**Validaciones asociadas:**
- No investir si no ACTIVE o MIN_REACHED
- No revertir si TARGET_REACHED
- No liquidar si no deadline pasado

**Reutilización:** 100% - Traducir a Anchor constraints

---

### 4.3 Ciclo de Liquidación de Pagos
```
1. Payment schedule se define en campaña
2. Fecha de pago llega (block.timestamp > paymentDate)
3. Backend/Admin calcula earnings = investmentAmount × ratio
4. Emite/transfiere tokens + colateral
5. Marca payment como isPaid
6. Backend sincroniza DB
```

**Reutilización:** 100% - Lógica idéntica en Solana

---

### 4.4 Colateral (Garantía)
```
Depositar:  Admin USDT → Vault controlado por programa
Bloquear:   isCollateralLocked = true mientras campaña ACTIVE
Ejecutar:   Si campaña FAILED o termina → liberar colateral
Liquidar:   Si retorno = 8%, calcular obligation = fundraisingGoal × 0.08
```

**Reutilización:** 100% - Vault es token account en Solana

---

### 4.5 Flujo de API
```
Admin → Request HTTP → Backend Controller
        ↓
        Validar JWT + Role
        ↓
        Llamar Blockchain Service
        ↓
        Construir transacción
        ↓
        Enviar a blockchain
        ↓
        Esperar confirmación
        ↓
        Actualizar DB
        ↓
        Response JSON
```

**Reutilización:** 100% - Estructura idéntica, solo cambio en Blockchain Service

---

## 5. MATRIZ RESUMIDA: % DE REUTILIZACIÓN POR COMPONENTE

| Componente | % Reutilización | Tipo | Esfuerzo |
|-----------|-----------------|------|----------|
| **Backend** | | | |
| - Models (Project, Campaign, Payment) | 95% | Adaptar | Bajo |
| - Controllers (endpoints) | 90% | Adaptar | Bajo |
| - Contract Services | 30% | Reescribir | Alto |
| - Authorization/JWT | 60% | Adaptar | Medio |
| **Frontend (Admin)** | | | |
| - Layouts y componentes UI | 95% | Adaptar | Bajo |
| - Dialogs y transacciones | 50% | Adaptar | Medio |
| - Wallet integration | 0% | Reescribir | Alto |
| - Redux store | 90% | Adaptar | Bajo |
| **Contratos** | | | |
| - Lógica de negocio | 100% | Reescribir | Alto |
| - Estructura de datos | 95% | Reescribir | Medio |
| - Validaciones | 100% | Reescribir | Bajo |
| **Solana Programs** | | | |
| - ProjectManager | NEW | Reescribir | Alto |
| - CampaignManager | NEW | Reescribir | Alto |
| - Tokenization | NEW | Reescribir | Medio |

---

## 6. ARCHIVOS CLAVE POR CATEGORÍA

### Backend (LoopBack 4)
- **Models:** [models/](backend/src/models/)
  - [campaign.model.ts](backend/src/models/campaign.model.ts)
  - [project.model.ts](backend/src/models/project.model.ts)
  - [payment.model.ts](backend/src/models/payment.model.ts)
  
- **Services:** [services/](backend/src/services/)
  - [contract.service.ts](backend/src/services/contract.service.ts) ← Adaptar
  - [campaign-contract.service.ts](backend/src/services/campaign-contract.service.ts) ← Reescribir
  - [project-contract.service.ts](backend/src/services/project-contract.service.ts) ← Reescribir
  
- **Controllers:** [controllers/](backend/src/controllers/)
  - [project.controller.ts](backend/src/controllers/project.controller.ts) ← Adaptar
  - [campaign.controller.ts](backend/src/controllers/campaign.controller.ts) ← Adaptar

### Frontend (Next.js + React)
- **Types:** [admin/src/types/types.ts](admin/src/types/types.ts) ← Adaptar
- **Layouts:** [admin/src/@layouts/](admin/src/@layouts/) ← Mantener
- **Views:** [admin/src/views/apps/proyectos/](admin/src/views/apps/proyectos/) ← Adaptar
- **Dialogs:** [admin/src/components/dialogs/](admin/src/components/dialogs/) ← Adaptar
- **Wallet:** [admin/src/@core/utils/contracts/verifyWallet.tsx](admin/src/@core/utils/contracts/) ← Reescribir

### Contratos Solidity → Anchor/Rust
- **Project:** [contracts/src/project/](contracts/src/project/)
  - ProjectFactory.sol → ProjectManager program
  - Project.sol → ProjectManager program
  - ProjectToken.sol → Token-2022 + Metaplex
  
- **Campaign:** [contracts/src/campaign/](contracts/src/campaign/)
  - BaseCampaign.sol → CampaignManager program base
  - TemporalCampaign.sol → CampaignManager program state
  - EquityCampaign.sol → CampaignManager program state

---

## 7. CONCLUSIÓN Y RECOMENDACIONES

### Estrategia de Migración Recomendada

1. **Fase 1 (Análisis detallado):** 
   - Revisar enums y tipos exactos en Solidity
   - Mapear cada validación on-chain a Anchor constraints
   - Confirmar schema de PostgreSQL con nuevas columnas Solana

2. **Fase 2 (Backend adaptación):**
   - Extender models con campos Solana (mint_address, program_derived_address, etc.)
   - Crear nuevos services: solana-contract.service.ts, solana-indexer.service.ts
   - Mantener 100% de endpoints API sin cambios

3. **Fase 3 (Contratos Anchor):**
   - Inicializar proyecto Anchor: `anchor init cattle_token_solana`
   - Implementar ProjectManager program
   - Implementar CampaignManager program
   - Traducir validaciones 1:1

4. **Fase 4 (Frontend adaptación):**
   - Reemplazar ethers + MetaMask por Solana Wallet Adapter
   - Adaptar dialogs de transacción (cambiar approve/call pattern)
   - Mantener 100% de layouts y formularios

5. **Fase 5 (Testing e integración):**
   - Test en testnet con 1 proyecto, 1 campaña, ciclo completo
   - Validar sincronización backend-blockchain
   - Validar frontend con wallet real

### Riesgos y Mitigaciones

| Riesgo | Mitigación |
|--------|-----------|
| Colisiones de PDAs | Usar seeds complejas: `[b"project", project_id.to_le_bytes()]` |
| Transacciones grandes | Usar Solana composable transactions, indexing para state sync |
| Gas (compute budget) | Solana no tiene gas, solo compute budget. Budget suficiente para el programa. |
| Cambios de architecture | Preservar LoopBack + PostgreSQL backend como sync layer. |
| Multisig delays | Testnet primero, definir threshold N-of-M temprano. |

