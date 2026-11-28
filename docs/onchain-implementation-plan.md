# On-chain Implementation Plan — Gap Closure

## Scope
Cerrar el delta entre el estado actual del programa Anchor `cattle_platform` y el flujo completo definido en `docs/solana_plan.md`.

## 1. Diagnóstico

### 1.1 Estado actual
- 28 instrucciones implementadas en Rust (`lib.rs`).
- 9 eventos declarados en IDL, pero solo 5 se emiten en `lib.rs`.
- 3 eventos definidos sin handler: `CollateralReleased`, `SchedulePaid`, `TxRecorded`.
- Backend (`anchor-client.service.ts`): solo helpers para instrucciones existentes.
- No existe la instrucción de pago de schedule ni la lógica on-chain de claim de pagos programados.

### 1.2 Gaps críticos
1. **Falta `pay_schedule`** — No hay forma de ejecutar un `CampaignSchedule` on-chain.
2. **Falta `claim_schedule_payment`** — No hay claim individual por inversor para pagos programados.
3. **Eventos faltantes** — `CollateralReleased`, `SchedulePaid`, `TxRecorded` nunca se emiten.
4. **Backend helpers ausentes** — `SolanaAnchorClientService` no expone métodos para las instrucciones nuevas.
5. **Estado en `CampaignStats`** — No acumula pagos pagados por schedule.

## 2. Decisiones de diseño

### 2.1 Modelo de pago de schedule
- **Opción A**: Pagar todo el schedule de una sola transacción (todos los investors).
  - Pros: simple, bajo overhead de firma.
  - Cons: alto compute, límite de cuentas en una instrucción (~64), fallo atómico si un investor no puede reclamar.
- **Opción B**: Pagar por investor (`claim_schedule_payment`). Cada investor reclama su parte cuando el schedule vence.
  - Pros: escalable, sin límite de investors, fallo no bloquea a otros.
  - Cons: requiere que el backend/u orquestador rastree quién cobró.
- **Decisión**: Opción B. Cada investor reclama individualmente. Esto alinea con el modelo de `claim_return` existente.

### 2.2 Cálculo de distribución por schedule
- `CampaignSchedule` define `capital_percentage` e `interest_percentage`.
- El monto a pagar por investor se calcula off-chain por el backend y se registra en `InvestorPosition.debt` (ya existe el campo `debt: u64`).
- On-chain solo valida que:
  1. El schedule existe y está marcado `is_paid = false`.
  2. El timestamp actual >= `payment_timestamp`.
  3. El caller es el investor de la posición.
  4. El monto a pagar (proporcional) no excede el vault.
- **Decisión**: El backend calcula la porción exacta por investor y la setea en `InvestorPosition.debt` antes de llamar a `claim_schedule_payment`, o bien la instrucción calcula on-chain desde `stats.distributable` y el porcentaje del schedule. 
  - **Elegido**: Calcular on-chain para evitar race conditions. La fórmula es:
    ```
    payout = (investor_position.amount * (capital_percentage + interest_percentage)) / total_raised
    ```
  - Esto requiere conocer `total_raised` en el momento del claim. Se toma de `Campaign.total_raised`.

### 2.3 Emisión de eventos
- Toda transición de estado y transferencia de fondos debe emitir evento.
- `TxRecorded` se emite genéricamente desde el backend via indexer, no desde el programa, para evitar ruido on-chain.

## 3. Cambios específicos

### 3.1 `state.rs` — Sin cambios estructurales
- `CampaignSchedule` ya tiene `is_paid` y `schedule_updates_count`.
- `InvestorPosition` ya tiene `debt` y `status`.
- **Agregar**: campo `schedule_index` en `InvestorPosition` para marcar hasta qué schedule ha cobrado el investor (opcional, pero recomendado para evitar doble cobro si hay múltiples schedules). 
  - Decisión: No agregar por ahora. Usar `CampaignSchedule.is_paid` a nivel de campaña es insuficiente porque hay múltiples schedules. 
  - **Alternativa**: Usar un array de `schedule_index` pagados en `InvestorPosition`, pero Anchor no soporta arrays dinámicos fácilmente.
  - **Solución**: Crear `InvestorScheduleClaim` PDA: `seed = ["schedule_claim", campaign_id, investor, index]`. Cada claim individual se registra una sola vez.

### 3.2 Cuenta nueva: `InvestorScheduleClaim`
```rust
#[account]
#[derive(InitSpace)]
pub struct InvestorScheduleClaim {
    #[max_len(32)]
    pub campaign_id: String,
    pub investor: Pubkey,
    pub schedule_index: u32,
    pub claimed: bool,
    pub bump: u8,
}
```

Seed: `SCHEDULE_CLAIM_SEED = b"schedule_claim"` + `campaign_id.as_bytes()` + `investor.key().as_ref()` + `index.to_le_bytes()`.

### 3.3 `events.rs` — Sin cambios
Los eventos necesarios ya existen: `SchedulePaid`, `ReturnClaimed`, `VestingReleased`, `CollateralReleased`.

### 3.4 `lib.rs` — Instrucciones nuevas y modificaciones

#### 3.4.1 Modificar `deposit_collateral` para emitir `CollateralReleased` (si aplica)
En el flujo actual no se libera colateral en `deposit_collateral`. La liberación ocurre en cancelación o settlement. 
- **Acción**: Emitir `CollateralReleased` en `cancel_campaign` cuando el vault se transfiere a treasury.
- Código: agregar `emit!(CollateralReleased { campaign_id: campaign_id.clone(), amount });` antes de `Ok(())` en `cancel_campaign`.

#### 3.4.2 Nueva instrucción: `pay_schedule`
Firma: `operations_authority` (o `treasury_authority` según policy).
Cuentas:
- `authority`
- `platform`
- `campaign`
- `stats`
- `schedule`
- `vault`
- `vault_authority`
Lógica:
1. Validar `schedule.is_paid == false`.
2. Validar `Clock::get().unix_timestamp >= schedule.payment_timestamp`.
3. Validar estado de campaña en `settlement_pending` o `settled`.
4. Marcar `schedule.is_paid = true`.
5. No transfiere fondos; solo marca el schedule como pagado.
6. Emitir `SchedulePaid`.
- **Nota**: No transfiere fondos porque el claim lo hace cada investor individualmente con `claim_schedule_payment`.

#### 3.4.3 Nueva instrucción: `claim_schedule_payment`
Firma: `investor` (titular de la posición).
Cuentas:
- `investor`
- `platform`
- `campaign`
- `stats`
- `schedule`
- `vault`
- `vault_authority`
- `position`
- `schedule_claim` (nueva PDA)
- `investor_usdt`
- `token_program`
Lógica:
1. Validar `schedule.is_paid == true`.
2. Validar `Clock::get().unix_timestamp >= schedule.payment_timestamp`.
3. Validar `schedule_claim.claimed == false` (o crearla).
4. Calcular payout on-chain:
   ```
   payout = (position.amount * (capital_percentage + interest_percentage)) / total_raised
   ```
   - Si `payout == 0` o > vault balance, retornar error.
5. Transferir `payout` desde vault a `investor_usdt`.
6. Marcar `schedule_claim.claimed = true`.
7. Emitir `SchedulePaid` (con index y amount pagado).

#### 3.4.4 Modificar `settle_campaign`
- Actualmente setea `stats.distributable = vault_balance`. 
- **Cambio**: Setear `stats.distributable = vault_balance.saturating_sub(campaign.collateral_amount)` (o la regla que defina la política). Para MVP, asumir que el vault contiene solo fondos de inversión (USDT) y el colateral está en cuenta separada. 
- **Decisión**: No cambiar por ahora. El vault actual contiene tanto colateral como inversiones. La política de separación se pospone a post-MVP.
- **Acción**: Emitir `CollateralReleased` en `cancel_campaign` cuando se devuelve el vault a treasury.

#### 3.4.5 Modificar `cancel_campaign`
- Ya existe pero no emite `CollateralReleased`. Agregar el evento.

### 3.5 `anchor-client.service.ts` — Helpers nuevos
Agregar métodos:
- `paySchedule(campaignId, index)` 
- `claimSchedulePayment(campaignId, projectId, index, investorUsdt, investor)`
- `depositCollateral(...)` ya existe.
- `buildInvestInstruction(...)` ya existe.
- Actualizar `depositCollateral` para usar seeds correctos si cambian.

### 3.6 `pda.ts` — Derivación de PDAs nuevas
Agregar:
- `deriveScheduleClaimPda(campaignId, investor, index)`
- `deriveCollateralVaultPda(campaignId)` (si se separan billeteras)

### 3.7 IDL — Regenerar
Tras cambios en `lib.rs`, regenerar IDL con `cargo build-sbf` y copiar a `solana/idl/cattle_platform.json` y `backend/src/solana/cattle_platform.idl.json`.

## 4. Orden de implementación

### Fase A: Estructura on-chain (Rust)
1. Agregar constantes de seed y struct `InvestorScheduleClaim` en `state.rs`.
2. Agregar `#[derive(Accounts)]` para `PaySchedule` y `ClaimSchedulePayment` en `lib.rs`.
3. Implementar `pay_schedule` en módulo `cattle_platform`.
4. Implementar `claim_schedule_payment` en módulo `cattle_platform`.
5. Modificar `cancel_campaign` para emitir `CollateralReleased`.
6. Modificar `invest` y `claim_return` para emitir eventos faltantes si aplica (verificar).

### Fase B: Regenerar IDL
1. `cargo build-sbf -p cattle_platform`
2. Copiar `target/idl/cattle_platform.json` a `solana/idl/` y `backend/src/solana/`.

### Fase C: Backend (TypeScript)
1. Actualizar `pda.ts` con `deriveScheduleClaimPda`.
2. Actualizar `anchor-client.service.ts` con `paySchedule` y `claimSchedulePayment`.
3. Actualizar `SolanaIndexerSyncService` para indexar `CampaignSchedule` y `InvestorScheduleClaim`.

### Fase D: Pruebas
1. Unit tests Rust para nuevas instrucciones.
2. Script de test TypeScript para flujo completo: create campaign → invest → add schedules → pay schedule → claim schedule payment.

## 5. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Compute limit en `claim_schedule_payment` (cálculo on-chain) | Limitar a u128, usar checked ops, validar divisor > 0. |
| Race condition en `schedule.is_paid` | `pay_schedule` usa `init_if_needed` o mutación atómica; no hay CU limit issue porque es simple set. |
| Vault insuficiente en claim | Validar `vault.amount >= payout` antes de transfer. |
| Doble claim | PDA `schedule_claim` con `claimed` impide re-ejecución. |
| Cambios de IDL rompen backend | Versionar IDL y actualizar ambos paths en CI. |

## 6. Criterios de aceptación

- [ ] `pay_schedule` compila y pasa `cargo build-sbf`.
- [ ] `claim_schedule_payment` compila, crea `InvestorScheduleClaim`, transfiere USDT y emite `SchedulePaid`.
- [ ] `cancel_campaign` emite `CollateralReleased`.
- [ ] IDL actualizado con 30 instrucciones (28 existentes + 2 nuevas).
- [ ] `anchor-client.service.ts` expone métodos tipados para nuevas instrucciones.
- [ ] Script end-to-end prueba: crear campaña, invertir, agregar 2 schedules, pagar schedule 1, claim investor 1, claim investor 2.
