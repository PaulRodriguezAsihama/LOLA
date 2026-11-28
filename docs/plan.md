# Plan General del Proyecto

Este archivo se establece como punto de entrada canónico para planificación.

## Fuente principal
- Ver detalle completo en `solana_plan.md`.
- Ver requerimientos en `clickup_import.csv`.

## Resumen ejecutivo
- Mantener arquitectura de tres capas: admin, backend, on-chain.
- Reescribir capa on-chain para Solana y adaptar backend/frontend.
- Implementar marco multi-proyecto y multi-campaña reusable.
- Priorizar trazabilidad entre estado on-chain y PostgreSQL.

## Regla de alineación para implementación
Todo requerimiento implementado desde CSV debe:
1. Mantener compatibilidad con el marco multi-proyecto/multi-campaña.
2. Evitar hardcodes de políticas y usar configuración versionable.
3. Preservar backend como orquestador y auditoría off-chain.

---

## Estado Actual (Julio 2026)

### ✅ Completado

#### On-chain (Solana Anchor)
- [x] Programa Anchor `cattle_platform` escrito (~1260 líneas, 28 instrucciones, 21 structs Accounts)
- [x] Compilación exitosa con `cargo build-sbf` (Solana CLI 3.1.10 / platform-tools 1.52)
- [x] Despliegue en devnet exitoso (slot 475067610)
- [x] Program ID: `EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd`
- [x] Wallet autoridad: `AfGYcgXibciVkSY6P2Mz4EXf5D6bq9j7RcTXVruaLqCV`
- [x] IDL manual creado en `solana/idl/cattle_platform.json` (28 instrucciones, 12 accounts, 9 eventos, 17 errores, 3 enums)
- [x] Stack warnings no-bloqueantes: 3 (CreateProject +64B, CreateCampaign +1000-1368B, Invest +1032-2256B)

#### Backend (LoopBack 4 — Solana layer)
- [x] `SolanaAnchorClientService` — Cliente Anchor con typed helpers
- [x] `pda.ts` — 12 funciones `findProgramAddressSync` coincidiendo con Rust
- [x] `constants.ts` — Program ID y seeds
- [x] `.env.docker` actualizado con SOLANA_RPC_URL, SOLANA_AUTHORITY_SECRET_KEY, SOLANA_PROGRAM_ID
- [x] `docker-compose.yml` actualizado con Solana env vars
- [x] IDL copiado a `backend/src/solana/cattle_platform.idl.json`

### 🔄 Pendiente

#### Backend
- [ ] Instanciar `SolanaAnchorClientService` en `application.ts` o `index.ts`
- [ ] Cargar IDL desde `cattle_platform.idl.json` en boot sequence
- [ ] Reemplazar servicios EVM por llamadas Solana

#### On-chain
- [ ] Script de inicialización (`initializePlatformRegistry`) con autoridades y defaults

#### Frontend
- [ ] Conectar Solana wallet (Wallet Adapter)
- [ ] Flujo crear/activar campañas desde UI

#### QA
- [ ] E2E tests piloto (US-5.2)
- [ ] Checklist Campaign 2 (US-5.3)

---

## Workflow de Build Definitivo

> **IMPORTANTE**: Anchor CLI 0.30.1 descarga su propio Solana 1.18.17 internamente. NO usar `anchor build`. Usar `cargo build-sbf` directamente.

### Build + Deploy (WSL2 — Linux nativo)

```bash
# 1. Sincronizar código desde Windows
cd ~/cattletoken-solana
cp /mnt/f/Projects/CattleToken/solana/programs/cattle_platform/src/*.rs \
   programs/cattle_platform/src/
cp /mnt/f/Projects/CattleToken/solana/programs/cattle_platform/Cargo.toml \
   programs/cattle_platform/

# 2. Build (usa Solana CLI 3.1.10, NO Anchor)
cargo build-sbf -p cattle_platform

# 3. Deploy en devnet
solana program deploy \
   --program-id target/deploy/cattle_platform-keypair.json \
   target/deploy/cattle_platform.so
```

### Sync IDL manual (solo tras cambios en instrucciones)

```bash
# Copiar IDL actualizado a Windows
cp target/idl/cattle_platform.json \
   /mnt/f/Projects/CattleToken/solana/idl/
cp target/idl/cattle_platform.json \
   /mnt/f/Projects/CattleToken/backend/src/solana/cattle_platform.idl.json
```

### Reset (si se necesita redeploy)

```bash
solana program close --programid EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd
# Luego build + deploy normal
```

---

## Convenciones Técnicas

### Nombres de seeds (Rust ↔ TypeScript)
| Constante Rust | Función TypeScript | Seed |
|---|---|---|
| `PLATFORM_SEED` | `derivePlatformPda` | `b"platform"` |
| `POLICY_SEED` | `derivePolicyPda` | `b"policy"` |
| `TEMPLATE_SEED` | `deriveTemplatePda` | `b"template"` |
| `PROJECT_SEED` | `deriveProjectPda` | `b"project"` |
| `MINT_SEED` | `deriveMintPda` | `b"token-mint"` |
| `METADATA_SEED` | `deriveMetadataPda` | `b"metadata"` |
| `CAMPAIGN_SEED` | `deriveCampaignPda` | `b"campaign"` |
| `VAULT_SEED` | `deriveVaultPda` | `b"vault"` |
| `STATS_SEED` | `deriveStatsPda` | `b"stats"` |
| `SCHEDULE_SEED` | `deriveSchedulePda` | `b"schedule"` |
| `POSITION_SEED` | `deriveInvestorPositionPda` | `b"position"` |
| `VESTING_SEED` | `deriveVestingPda` | `b"vesting"` |
| `VESTING_STATE_SEED` | *(pendiente)* | `b"vesting-state"` |
| *(pendiente)* | `deriveCollateralVaultPda` | `b"collateral-vault"` |

### Stack tecnológico
- **Solana CLI**: 3.1.10 (platform-tools 1.52)
- **Anchor**: 0.30.1 (solo para IDL types — build con cargo build-sbf)
- **Rust**: 1.92.0 (cargo 1.92.0)
- **Backend**: Node.js / LoopBack 4 (dockerizado)
- **Base de datos**: PostgreSQL 16
- **Red destino**: devnet (programa ya desplegado)
