# CattleToken - Arquitectura del Sistema

## Diagrama General

```mermaid
graph TB
    subgraph "Frontend (Next.js + React)"
        A[Admin Dashboard] --> B[Pages / App Router]
        B --> C[Components]
        B --> D[Contexts / Providers]
        B --> E[Peticiones / API Client]
        B --> F[Hooks / Utils / Types]
    end

    subgraph "Backend (NestJS/Express + TypeScript)"
        G[API Controllers] --> H[Services]
        H --> I[Repositories]
        I --> J[Models / Database]
        H --> K[Solana Services]
        K --> L[Anchor Client / PDA / Transactions]
    end

    subgraph "Smart Contracts (Anchor + Rust)"
        M[Cattle Platform Program] --> N[Campaigns]
        M --> O[Projects]
        M --> P[Investments]
        M --> Q[Collateral / Tokens]
        M --> R[Platform Registry]
        M --> S[Policy Registry]
    end

    subgraph "Infrastructure"
        T[(PostgreSQL)]
        U[Docker Compose]
        V[Solana RPC / Devnet/Mainnet]
        W[Local upload volume]
    end

    A -->|REST API| G
    K -->|RPC Calls| V
    I --> T
    H --> W
```

---

## Estructura de Directorios

```
CattleToken/
├── admin/                          # Frontend Next.js 14 (App Router)
│   ├── src/
│   │   ├── app/                    # Rutas y páginas (App Router)
│   │   │   ├── (dashboard)/        # Layout autenticado
│   │   │   │   ├── dashboards/
│   │   │   │   │   ├── solana-campaigns/    # Gestión campañas Solana
│   │   │   │   │   ├── mis-inversiones/      # Dashboard inversor
│   │   │   │   │   └── proyectos-antiguos/   # Proyectos archivados
│   │   │   ├── (blank-layout-pages)/ # Páginas públicas
│   │   │   └── front-pages/          # Landing, login, etc.
│   │   ├── components/
│   │   │   ├── dialogs/              # Modales (invertir, reclamar, etc.)
│   │   │   ├── layout/               # Menús, headers, footers
│   │   │   └── shared/               # Componentes reutilizables
│   │   ├── contexts/                 # React Context (Wallet, Auth)
│   │   ├── hooks/                    # Custom hooks
│   │   ├── libs/                     # Librerías Solana (invest, PDA, etc.)
│   │   ├── peticiones/               # Cliente API (REST + Solana)
│   │   │   └── client/               # Endpoints tipados
│   │   ├── redux-store/              # Estado global (Redux Toolkit)
│   │   ├── types/                    # Tipos TypeScript compartidos
│   │   └── utils/                    # Utilidades
│   ├── e2e/                          # Tests E2E (Playwright)
│   │   ├── api/                      # Helpers API
│   │   ├── pages/                    # Page Objects
│   │   ├── scenarios/                # Casos de prueba
│   │   ├── solana/                   # Helpers Solana (PDA, wallet, tx)
│   │   └── utils/                    # DB helpers, test data
│   └── package.json
│
├── backend/                          # Backend Node.js/TypeScript
│   ├── src/
│   │   ├── controllers/              # Controladores REST
│   │   │   ├── *.controller.ts       # Controladores tradicionales
│   │   │   ├── solana-*.controller.ts # Controladores Solana
│   │   │   ├── requests/             # DTOs de entrada
│   │   │   └── responses/            # DTOs de salida
│   │   ├── services/                 # Lógica de negocio
│   │   │   ├── *.service.ts          # Servicios tradicionales
│   │   │   └── solana-*.service.ts   # Servicios Solana/Blockchain
│   │   ├── repositories/             # Acceso a datos
│   │   ├── models/                   # Modelos DB (Sequelize/TypeORM)
│   │   ├── solana/                   # Integración Solana
│   │   │   ├── anchor-client.service.ts
│   │   │   ├── pda.ts                # Program Derived Addresses
│   │   │   ├── constants.ts
│   │   │   └── initialize-platform.ts
│   │   ├── middlewares/              # Middlewares Express
│   │   ├── schemas/                  # Validación (Joi/Zod)
│   │   ├── types/                    # Tipos compartidos
│   │   └── utils/                    # Utilidades
│   ├── scripts/                      # Scripts de testing/deploy
│   └── package.json
│
├── solana/                           # Smart Contracts (Anchor/Rust)
│   ├── programs/
│   │   └── cattle_platform/          # Programa principal
│   │       └── src/
│   │           ├── lib.rs            # Entry point
│   │           ├── instructions/     # Instrucciones (IX)
│   │           ├── state/            # Cuentas/Estado
│   │           ├── errors/           # Errores custom
│   │           └── events/           # Eventos
│   ├── idl/                          # IDLs generados
│   ├── Anchor.toml
│   └── Cargo.toml
│
├── docker-compose.yml                # Orquestación local
├── docker-compose.admin.yml          # Frontend + deps
├── postgres-init/                    # Init scripts DB
├── docs/                             # Documentación
└── scripts/                          # Scripts utilitarios
```

---

## Flujo de Datos Principal

### 1. Crear Campaña Solana
```
Admin UI → POST /solana-campaigns → SolanaCampaignController
    → SolanaCampaignService.create()
    → SolanaPDAService (derivar PDAs)
    → Anchor Client → cattle_platform::create_campaign IX
    → Solana RPC → Confirmación → Guardar en DB
```

### 2. Inversión en Campaña
```
User UI → SolanaWalletConnector (Phantom/Solflare)
    → SolanaInvestmentService.prepareInvestment()
    → PDA derivation (investor, campaign, vault)
    → Anchor Client → cattle_platform::invest IX
    → Signature → Backend: POST /solana-investments (indexar)
    → DB: solana_investments + solana_txs
```

### 3. Indexado de Eventos
```
SolanaIndexerSyncService (cron/poller)
    → getSignaturesForAddress / getTransaction
    → Parse logs → Identificar eventos (invest, claim, close)
    → Actualizar DB (campaigns, investments, txs)
    → Notificar via WebSocket/SSE si aplica
```

---

## Componentes Clave por Dominio

### Frontend (admin)
| Componente | Responsabilidad |
|------------|-----------------|
| `SolanaWalletProvider` | Conexión wallet (Phantom, Solflare, etc.) |
| `SolanaWalletConnector` | Botón conectar + selección wallet |
| `solana-invertir` dialog | Modal inversión con validación |
| `solana-reclamar-retorno` dialog | Reclamar returns/tokens |
| `peticiones/client/*` | Cliente API tipado (REST + Solana) |
| `libs/invest-solana.ts` | Helpers transacciones frontend |

### Backend
| Servicio | Responsabilidad |
|----------|-----------------|
| `SolanaCampaignService` | CRUD campañas on-chain + off-chain |
| `SolanaInvestmentService` | Inversiones, claims, returns |
| `SolanaProjectService` | Proyectos tokenizados |
| `SolanaCollateralService` | Colateral, tokens, precios |
| `SolanaPDAService` | Derivación determinística PDAs |
| `SolanaTxService` | Construir, firmar, enviar TXs |
| `SolanaIndexerSyncService` | Indexar eventos on-chain |
| `SolanaPermissionService` | Verificar permisos (PDA owners) |
| `SolanaPublishService` | Publicar/actualizar metadatos IPFS |

### Smart Contract (cattle_platform)
| Instrucción | Descripción |
|-------------|-------------|
| `initialize_platform` | Configurar registry global |
| `create_project` | Crear proyecto tokenizado |
| `create_campaign` | Lanzar campaña de funding |
| `invest` | Invertir SOL/USDC en campaña |
| `claim_return` | Reclamar tokens/returns |
| `close_campaign` | Cerrar campaña (success/fail) |
| `update_campaign_status` | Cambiar estado |
| `set_policy` / `set_template` | Governance |

---

## Tecnologías

| Capa | Stack |
|------|-------|
| Frontend | Next.js 14, React 18, TypeScript, Tailwind, Redux Toolkit |
| Backend | Node.js, Express/NestJS-like, TypeScript, Sequelize |
| Database | PostgreSQL |
| Blockchain | Solana, Anchor 0.30, Rust |
| Testing | Jest (unit), Playwright (e2e), Anchor test |
| DevOps | Docker, Docker Compose, GitLab CI |
| Storage | Volumen local de Docker |

---

## Variables de Entorno Críticas

```env
# Backend
DATABASE_URL=postgresql://...
SOLANA_RPC_URL=https://api.devnet.solana.com
SOLANA_PROGRAM_ID=<CattlePlatform Program ID>
ANCHOR_PROVIDER_URL=https://api.devnet.solana.com
ANCHOR_WALLET=~/.config/solana/id.json
IPFS_GATEWAY=https://ipfs.io/ipfs/
LOCAL_STORAGE_DIR=.local-files

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_SOLANA_RPC=https://api.devnet.solana.com
NEXT_PUBLIC_PROGRAM_ID=<CattlePlatform Program ID>
```

---

## Comandos Útiles

```bash
# Desarrollo completo
docker-compose up -d          # DB + Backend
cd admin && pnpm dev          # Frontend

# Solo backend
cd backend && npm run dev

# Tests
cd backend && npm test                    # Unit
cd admin/e2e && pnpm test                 # E2E Playwright
cd solana && anchor test                  # Smart contract

# Deploy contratos Solana
cd solana && anchor build && anchor deploy --provider.cluster devnet

# Generar IDL/Types
cd solana && anchor idl init --program-id <ID> <output.json>
# Types se generan en admin/src/types/solana-types.ts
```