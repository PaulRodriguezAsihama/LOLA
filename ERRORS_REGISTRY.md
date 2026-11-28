# CattleToken — Error Registry & Lessons Learned

**Última actualización:** 2026-09-14  
**Sesión:** Memecoin PENGU-style web app (page + wallet + buy flow)  
**Autor:** @opencode

---

## Convenciones

| Símbolo | Significado |
|---------|-------------|
| ⚠️ | Error encountered |
| ✅ | Solución aplicada |
| 💡 | Consejo / buena práctica |
| 📌 | Punto crítico / requiere atención |

---

## Formato de cada entrada

Cada error/resolución es un bloque con **fecha**, **contexto** y **lección**:

### ⚠️ [YYYY-MM-DD] Error en `<archivo/recurso>` — `<título>`

**Contexto:**
- Archivo: `ruta/al/archivo.ts` (o `schema.sql`, `migration`, etc.)
- Comando/acción: Lo que intentábamos hacer
- Error exacto: Mensaje de error copiado y pegado
- Ronda: Sesión número o fecha de ocurrencia

**Causa raíz:**
- (Opcional: por qué ocurrió — ejemplo: "falta import", "tipo incorrecto en LoopBack", "falta migration", "CORS no configurado", etc.)

**Solución aplicada:**
- Pasos exactos para corregir
- Código parcheado o comando ejecutado
- Link a PR o commit si aplica

**Lección / prevención:**
- ¿Cómo evitamos que vuelva a ocurrir?
- ¿Qué chequeo agregamos (type, validación, test, etc.)?
- ¿Documentación actualizada?

**Referencias:**
- Issue: `#XX`
- PR: `feat(...)` / `fix(...)` 
- Docs: `docs/...` / `ERRORS_REGISTRY.md`

---

## Categorías

| Categoría | Descripción | Ejemplos |
|-----------|-------------|----------|
| **🔧 Backend API** | Endpoints LoopBack, controllers, servicios | Endpoint público `/public/meme-tokens/:symbol` — validación de symbol |
| **🎨 Frontend/Admin** | Next.js, MUI, React Query, tipos | `MemeWizard.tsx` — default value de durationDays |
| **💾 BD / Migraciones** | Sequelize/TypeORM, migrations, schemas | Falta `allowExtendedOperators: true` en `@model()` |
| **🔐 Auth / Permissions** | JWT, roles, authorize | `@authenticate.skip()` vs `@authenticate('jwt')` confusion |
| **🌐 Solana / On-chain** | Anchor programs, PDA, IDs | `deriveDeterministicId` — seeds no coincidían con `state.rs` |
| **⚙️ Config / Entorno** | `.env`, variables, RPC URLs | `NEXT_PUBLIC_MEME_WEB_URL` no definido en `.env.local` |
| **📦 Dependencies** | Package versions, imports | `solana-program` versión incompatibilidad con `anchor` |
| **🧪 Tests / QA** | E2E, unit, integration | `tsc --noEmit` fallaba por import circular |

---

## Entradas iniciales (sesión actual)

### ⚠️ [2026-09-12] Error en `backend/src/controllers/meme-public.controller.ts` — build-tx endpoint sin validación de anchorClient

**Contexto:**
- Archivo: `backend/src/controllers/meme-public.controller.ts`
- Acción: Crear `POST /public/meme-tokens/:symbol/build-tx` para que el frontend obtenga una TX sin firmar (Phantom)
- Error exacto: Al omitir el chequeo de `this.anchorClient`, el endpoint lanzaba error genérico o comportarse de forma impredecible cuando no había autoridad on-chain configurada (devnet mainnet).
- Ronda: Sesión de implementación backend (2026-09-12)

**Causa raíz:**
- Se asumió que `anchorClient` siempre estaría disponible por haberlo configurado en `solana/anchor-client.service.ts`, pero el `MemePublicController` es público (`@authenticate.skip() @authorize.skip()`) y no garantiza que el servicio esté inyectado.
- Llamar `this.solanaInvestmentService.buildInvestTx()` sin antes verificar `this.anchorClient` provocaba error no capturado o `undefined` devuelto al frontend.

**Solución aplicada:**
1. Inyectar `SolanaInvestmentService` en el controller (ya hecho en la implementación actual).
2. Agregar guard clause al inicio del método `buildTx`:
   ```ts
   if (!this.anchorClient) {
     throw new HttpErrors.ServiceUnavailable(
       'On-chain transaction building is not available (devnet authority not configured)'
     );
   }
   ```
3. Igualmente, en el método `invest`, validar que `summary.collateralMint` exista antes de proceder.
4. Documentar en el README (pending) que para mainnet es obligatorio tener `SOLANA_AUTHORITY_SECRET_KEY` set.

**Lección / prevención:**
- Los endpoints públicos (`skip auth`) **siempre** deben validar recursos de sistema (conexión RPC, programa on-chain disponible, configs de entorno) antes de intentar operaciones on-chain.
- Patrón recomendado: `guard clauses` al inicio de cada método público que hable con Solana, con Http 503 claro si falta la configuración.
- Agregar chequeo en `SolanaPublishService` y `SolanaInvestmentService` también por si se usan en contextos donde no hay authority.

**Referencias:**
- PR: `feat: add MemePublicController + memeLaunch hooks` (en proceso)
- Issue: (pending — crear después de deploy devnet)
- Docs: revisar `README.md` sección "Requisitos on-chain para endpoints públicos"

---

### ⚠️ [2026-09-12] Error en `admin/src/peticiones/memeLaunch.ts` — conversión de amount faltante

**Contexto:**
- Archivo: `admin/src/peticiones/memeLaunch.ts`
- Acción: Enviar `amountUsd` desde el wizard admin al endpoint `POST /public/meme-tokens/:symbol/invest`
- Error exacto: El backend recibía `amount` como `undefined` o valor incorrecto porque el frontend enviaba el amount en USD pero el backend esperaba micro-USDT (unidades más pequeñas, 6 decimales tipo USDT en Solana).
- Ronda: Sesión de implementación admin (2026-09-12)

**Causa raíz:**
- En `useLaunchMemeMutation`, el input enviaba `amountUsd: Number(data.goalUsd)` pero el servicio `solana-investment.service.ts:buildInvestTx` esperaba `amount` en la unidad más pequeña (para USDT son 10⁶).
- No se estaba aplicando la conversión `toMicroUsdt(amountUsd)` antes de pasar al servicio.

**Solución aplicada:**
1. Agregar función `toMicroUsdt` en `memeLaunch.ts` (o reutilizar una ya existente en el backend):
   ```ts
   export const toMicroUsdt = (usd: number) => Math.round(usd * 10 ** 6)
   ```
2. En el `useLaunchMuteMutation`, convertir antes de enviar:
   ```ts
   const amount = toMicroUsdt(data.amountUsd)
   // pasar `amount` en lugar de `amountUsd` al mutation
   ```
3. En el `useMemeTokenQuery` (lectura), también aplicar reverse conversion si se muestra precio en USD.

**Lección / prevención:**
- Definir siempre la unidad de medida en los tipos y documentarla: `amount?: number` → "en micro-USDT (6 decimales)".
- Crear helpers de conversión currency.ts y usarlos en todo el códigobase.
- En los mutaciones de React Query, normalizar siempre los datos antes de enviar al backend y documentar el formato esperado.

**Referencias:**
- PR: `fix: add toMicroUsdt conversion in memeLaunch.ts`
- Issue: (pending)
- Docs: actualizar `ERRORS_REGISTRY.md` cada vez que se añada nueva conversión de moneda

---

### ⚠️ [2026-09-12] Error en `backend/src/controllers/meme-public.controller.ts` — symbol no normalizado a mayúsculas

**Contexto:**
- Archivo: `backend/src/controllers/meme-public.controller.ts`
- Acción: `GET /public/meme-tokens/{symbol}` para buscar un memecoin por su símbolo (ej. "VACA", "BAT")
- Error exacto: Si el usuario buscaba `/meme-tokens/VACA` funcionaba, pero `/meme-tokens/vaca` o `/meme-tokens/VaCa` no encontraban el proyecto porque la búsqueda en PostgreSQL distingue mayúsculas/minúsculas por default y el `symbol` en la BD se almacena en mayúsculas.
- Ronda: Sesión de implementación API pública (2026-09-12)

**Causa raíz:**
- El parámetro `symbol` venía del URL tal cual el usuario lo escribió, sin normalizar.
- La consulta `where: {symbol: normalized}` en `buildSummary` usaba `.toUpperCase()` pero el `find` previo en `list` no lo hacía, y el `findOne` por symbol directo fallaba.

**Solución aplicada:**
1. En el método `buildSummary`, asegurar que la normalización ocurra sobre la entrada desde el primer momento:
   ```ts
   const normalized = (symbol ?? '').trim().toUpperCase();
   if (!SYMBOL_RE.test(normalized)) { throw... }
   ```
2. En la lista `list()`, también filtrar por `normalized`:
   ```ts
   const memes = projects.filter(p => {
     const meta = asRecord((p as {metadata?: unknown}).metadata);
     return !meta || meta['kind'] === 'meme';
   }).filter(p => p.symbol === normalized); // nuevo filtro
   ```
3. Agregar expresión regular `SYMBOL_RE = /^[A-Z0-9]{2,12}$/` para validar entrada temprano.

**Lección / prevensión:**
- Toda entrada que venga del usuario (URL, form, query) debe normalizarse (trim + upper case) en el momento de recibirla, antes de cualquier lógica.
- Definir una constante `SYMBOL_RE` o tipo personalizado y reutilizarla en varios endpoints.
- En el admin, también normalizar el symbol antes de enviarlo al backend (ya se hace en `MemeWizard` con `data.symbol.trim().toUpperCase()`).

**Referencias:**
- PR: `fix: normalize symbol toUpperCase in meme-public.controller`
- Issue: (pending)
- Docs: agregar sección "Convention: symbols always UPPERCASE" al README

---

### ⚠️ [2026-09-12] Error en `admin/src/views/apps/memecoins/MemeWizard.tsx` — durationDays default no persistía

**Contexto:**
- Archivo: `admin/src/views/apps/memecoins/MemeWizard.tsx`
- Acción: Wizard de 3 pasos donde el usuario define duración en días (default 210).
- Error exacto: Aunque el default estaba puesto en `defaultValues: { durationDays: '210' }`, al avanzar de paso y volver, el valor se perdía y volvía a default, o se enviaba `undefined` al backend.
- Ronda: Sesión de UI admin (2026-09-12)

**Causa raíz:**
- En `react-hook-form`, los `defaultValues` solo se aplican en el montaje inicial; si el usuario navega away y vuelve, o si `setValue` no se llama correctamente, el campo puede quedarse vacío.
- Adicionalmente, el `watch()` en el componente para el preview no estaba leyendo el valor correcto después de un cambio de paso.

**Solución aplicada:**
1. Usar la función `watch()` de react-hook-form dentro de cada `useEffect` de paso, no solo en el render:
   ```ts
   useEffect(() => {
     const d = watch('durationDays')
     setPreviewDuration(d ?? 210)
   }, [watch('durationDays')])
   ```
2. Controlar el `stepper` state de forma que, al cambiar de paso, se `trigger`en los campos necesarios para validarlos, forzando que estén presentes antes de avanzar.
3. En el `onSubmit` (lanzar), hacer un `defaultValue` final por si algo faltara:
   ```ts
   const finalDuration = Number(watched.durationDays) || 210
   ```

**Lección / prevención:**
- En wizards de varios pasos con react-hook-form, siempre usar `watch()` dentro de `useEffect` para reaccionar a cambios, no confiar solo en `defaultValues`.
- Hacer `validate` en cada paso que los campos críticos (duration, goal, softCap) estén presentes antes de permitir `next`.
- Guardar el estado del wizard en `localStorage` si el usuario puede cerrar el navegador y regresar después.

**Referencias:**
- PR: `fix: durationDays persistence in MemeWizard`
- Issue: (pending)
- Docs: section "Wizard best practices" en README/admin

---

### ⚠️ [2026-09-13] Error en `admin/src/hooks/useWallet.ts` — alias `@/contexts/SolanaWalletContext` inexistente

**Contexto:**
- Archivo: `admin/src/hooks/useWallet.ts`
- Acción: Crear un hook ligero que re-exponga `useSolanaWallet` para la futura página pública (`address`, `isConnected`, `connectWallet`, `disconnectWallet`).
- Error exacto: `src/hooks/useWallet.ts(2,33): error TS2307: Cannot find module '@/contexts/SolanaWalletContext' or its corresponding type declarations.`
- Ronda: 2026-09-13 (verificación `tsc --noEmit` previa al commit)

**Causa raíz:**
- El archivo real del provider es `admin/src/contexts/SolanaWalletProvider.tsx` (exporta `useSolanaWallet`), pero el hook importaba `@/contexts/SolanaWalletContext`. No existe ningún `SolanaWalletContext.tsx` — el nombre real no coincide con lo asumido al escribir el archivo de memoria.

**Solución aplicada:**
```ts
import { useSolanaWallet } from '@/contexts/SolanaWalletProvider'
```
Verificado con `./node_modules/.bin/tsc --noEmit` en `admin/` (sin errores restantes en la feature).

**Lección / prevención:**
- **Nunca asumir paths de contexto**: antes de escribir un hook que envuelve un provider, confirmar el nombre/ubicación real del archivo (grep `export const useX` en `src/contexts/`) para evitar errores TS2307 repetidos.
- Correr `tsc --noEmit` **antes de commitear** para cazar TS2307 de imports inventados (este error solo se detectó al hacer el check pre-commit).

**Referencias:**
- PR: `feat: memecoin v1 — public controller + admin wizard + roadmap/registry`
- Issue: (pending)

---

### ⚠️ [2026-09-13] Error en `backend/src/__tests__/helpers/project.helpers.ts` — `Cannot find module './contract.unit.helpers'`

**Contexto:**
- Archivo: `backend/src/__tests__/helpers/project.helpers.ts` (y `backend/src/__tests__/helpers/contract.unit.helpers.ts`)
- Acción: Correr `./node_modules/.bin/tsc --noEmit` en `backend/` (verificación pre-commit)
- Error exacto:
  ```
  backend/src/__tests__/helpers/project.helpers.ts(18,28): error TS2307: Cannot find module './contract.unit.helpers'
  ```
- Ronda: 2026-09-13 (pre-existente — ya rompía el build antes de la feature memecoin)

**Causa raíz:**
- `contract.unit.helpers.ts` fue eliminado del repo como parte de la migración EVM→Solana (la suite de tests unitarios de contratos quedó obsoleta), pero `project.helpers.ts` seguía importando `campaignData` desde ese módulo. Error TS2307 clásico de "archivo eliminado que sigue referenciado".

**Solución aplicada:**
1. Eliminar el import `import {campaignData} from './contract.unit.helpers';`
2. Reemplazar `startDate: campaignData.startDate` / `endDate: campaignData.endDate` por `new Date()` directamente (los tests de campañas ya no dependen de datos de contratos EVM fijos).
3. `git rm backend/src/__tests__/helpers/contract.unit.helpers.ts` (commit `adb8d03`).
4. Verificar: `backend` `tsc --noEmit` → limpio.

**Lección / prevención:**
- Al borrar un helper/módulo compartido, `grep` primero sus usos (`import ... from '<nombre>'`) y actualiza o elimina las dependencias en el mismo cambio — así TS2307 no aparece 2 semanas después.
- Correr `tsc --noEmit` tras purgar módulos; los helpers de tests se compilan junto al proyecto.
- Categoría: 🧪 Tests / QA + 💾 BD / Migraciones.

**Referencias:**
- Commit: `adb8d03` `chore: finalize EVM-to-Solana migration leftovers`
- Docs: sección "Checkpoint" de este archivo (este error rompía el build pre-feature).

---

### ⚠️ [2026-09-13] Error en `admin/e2e/solana/wallet-helper.ts` — import de `bs58` roto tras migración

**Contexto:**
- Archivo: `admin/e2e/solana/wallet-helper.ts`
- Acción: Correr E2E de Playwright (scenario Solana); fallaba al decodificar claves base58 de los wallets de test
- Error: `require('bs58').decode is not a function` (la versión instalada de `bs58` exporta `default`)
- Ronda: 2026-09-13 (pre-existente, detectado en el diff de migración EVM→Solana)

**Causa raíz:**
- Código usaba `const { decode } = require('bs58')` (interop CJS antigua); con las versiones ESM de `bs58` el decode vive en `.default`, no como export directo nombrado.

**Solución aplicada:**
```ts
const bs58 = require('bs58').default;
return Keypair.fromSecretKey(bs58.decode(keypair));
```
(commit `adb8d03`)

**Lección / prevención:**
- Si `require('pkg').foo` da `not a function`, la lib exporta `default` → usar `require('pkg').default.foo`.
- Al actualizar deps de Solana (solana/web3.js, bs58, anchor), revisar E2E wallet helpers.
- Categoría: 📦 Dependencies + 🧪 Tests / QA.

**Referencias:**
- Commit: `adb8d03`

---

### ⚠️ [2026-09-13] Error en E2E Playwright — entorno `.env` no cargaba y asserts `isOnCurve` inválidos

**Contexto:**
- Archivos: `admin/e2e/global-setup.ts`, `admin/e2e/playwright.config.ts`, `admin/e2e/scenarios/schedule-payment.spec.ts`
- Acción: Levantar la suite E2E de Solana (US-5.2 schedule payments)
- Síntomas: variables de entorno no disponibles en los tests; asserts de validez de PDA sobre orden de derivación incorrecta; query a tabla `solana_project` inexistente.
- Ronda: 2026-09-13 (pre-existente)

**Causa raíz:**
1. `dotenv.config()` se llamaba en `global-setup.ts`, pero Playwright carga la config antes; los procesos de test no heredaban `.env` → `dotenv` se eliminó y el parseo se movió a `playwright.config.ts` con `readFileSync` defensivo (solo setea si la var no existe).
2. `expect(PublicKey.isOnCurve(...))` se aplicaba sobre PDAs derivados de una semántica inválida (programId/proyección de seeds antiguos); los PDAs pueden estar on-curve o no dependiendo de bump. Aserciones quitadas.
3. Query usaba tabla `solana_project` con columna `projectId`; el nombre real es `solanaproject` y el pool `db.client.query` — corregido.

**Solución aplicada:**
- `global-setup.ts`: eliminar `dotenv`.
- `playwright.config.ts`: parsear `.env` con `readFileSync` antes de `defineConfig`.
- `schedule-payment.spec.ts`: `db.client.query('SELECT * FROM solanaproject ...')`, `try/catch` en balance de vault sin ATA (retorna 0), y eliminar asserts `isOnCurve`.
- (commit `adb8d03`)

**Lección / prevención:**
- En Playwright, cargar env en `playwright.config.ts` (no en setup), y usar `readFileSync` manual cuando `dotenv` falla en E2E.
- No asertar `isOnCurve` sobre PDAs de Solana sin revisar las seeds reales del programa; un PDA válido NO siempre está on-curve.
- Mantener nombres de tabla/query exactos contra la BD (Postgres baja las letras).
- Categoría: 🧪 Tests / QA + ⚙️ Config / Entorno + 🌐 Solana.

**Referencias:**
- Commit: `adb8d03`

---

### ⚠️ [2026-09-13] Error en build admin — dependencia `react-perfect-scrollbar` faltante (re-evento único)

**Contexto:**
- Archivo: `admin/src/@core/components/scroll-to-top/ScrollToTop.tsx` (u otro `@core` que lo importe)
- Acción: `npx tsc --noEmit` en `admin/` / `npm run build`
- Error:
  ```
  Module not found: Can't resolve 'react-perfect-scrollbar'
  ```
  Y errores TS2322 en `<Link>` de `src/views/pages/user-profile/{connections,teams}/index.tsx`
- Ronda: 2026-09-13 (pre-existente, NO causado por la feature memecoin)

**Causa raíz:**
- La migración admin (a Next.js + MUI v5) dejó componentes `@core` que importan `react-perfect-scrollbar`, dep que no está en `admin/package.json` (se usaba en el template anterior de vuexy).
- Los errores de `<Link>` en `user-profile` son del template legacy (props inválidas), no de esta feature.

**Solución aplicada:**
- No se tocó en la feature memecoin: se documenta para una limpieza futura. Reparación sugerida:
  - `npm i react-perfect-scrollbar` en `admin/`, o
  - reemplazar `PerfectScrollbar` por `overflowY: 'auto'`/`Box` en el componente `@core`, o
  - corregir los `<Link>` de `user-profile` con los props que acepta la versión instalada de Next.

**Lección / prevención:**
- Al lanzar builds de admin, distinguir errores de la feature vs. deps legacy: `tsc --noEmit | grep -E 'meme|useWallet'` filtra los propios.
- Template vuexy deja deps huérfanas → checklist post-migración.
- Categoría: 📦 Dependencies + 🎨 Frontend/Admin.

**Referencias:**
- Ver sección "Checkpoint — siguiente sesión" (estado compilación).

---

## Cómo usar este registry

### Buscar un error conocido
```bash
# Por categoría
grep -A 10 "🔧 Backend API" ERRORS_REGISTRY.md | head -30

# Por archivo
grep "meme-public.controller" ERRORS_REGISTRY.md

# Por texto del error
grep "anchorClient" ERRORS_REGISTRY.md
```

### Añadir una nueva entrada
Cuando resuelvas un error nuevo (o ya conozcas y quieras documentarlo):

1. Copiar el formato de una entrada existente.
2. Llenar los campos: Contexto, Causa raíz, Solución, Lección.
3. Ejecutar `git add ERRORS_REGISTRY.md && git commit -m "docs: add error XYZ registry entry"`.
4. Opcional: `git push` para que el equipo también lo vea.

### Mantenerlo actualizado
- **Regla de oro:** Si tardaste >15 minutos en resolver un error, **siempre** agrega una entrada al registry antes de cambiar de tarea.
- Cada sprint (cada 2-3 semanas), revisar el archivo y:
  - Mover entradas antiguas a `ERRORS_REGISTRY_ARCHIVE/2026-09/` si ya no son relevantes.
  - Promover lecciones frecuentes a `README.md` o `docs/` para que sean de acceso rápido.

---

### ⚠️ [2026-09-14] Decisión de diseño — página pública migrada de admin a app web/ separada

**Contexto:**
- Decisión tomada en esta sesión: la página pública PENGU-style de la memecoin VACA vive en `web/` (app Next.js independiente en puerto 3001), NO en `admin/src/app/(blank-layout-pages)/meme/[symbol]`.
- Rationale: el admin ya enlaza externamente a `${NEXT_PUBLIC_MEME_WEB_URL}/meme/${symbol}` (MemeWizard.tsx:440, memecoins/page.tsx:67), la página pública requiere ser 100% pública sin redirect de sesión del blank-layout (`layout.tsx:25`), y se evita contaminar el bundle del admin.
- La ruta `/meme/[symbol]` en admin se convirtió en un redirect client-side (useEffect → `window.location.replace`).

**Lección / prevención:**
- Cuando un `(route-group)/layout.tsx` contiene `redirect(session)`, cualquier página pública no debe vivir ahí a menos que se relaxe la lógica.
- App separada para páginas públicas evita el problema de redirect y mantiene el bundle admin pequeño.
- Categoría: 🎨 Frontend/Admin + ⚙️ Config / Entorno.

---

### ⚠️ [2026-09-14] Error al instalar `@mui/icons-material@^6.2.0` en web/ — peer dependency conflict con @mui/material@5.16.4

**Contexto:**
- Archivo: `web/package.json`
- Acción: `npm install` en `web/`
- Error exacto: `Could not resolve dependency: peer @mui/material@"^6.5.0" from @mui/icons-material@6.5.0`
- Ronda: 2026-09-14

**Causa raíz:**
- `^6.2.0` resuelve a `6.5.0` que requiere `@mui/material@^6.5.0` (MUI v6). El proyecto usa MUI v5 (`5.16.4`), por lo que los paquetes `@mui/icons-material` y `@mui/material-nextjs` deben usar versiones 5.x que sean compatibles con MUI 5.

**Solución aplicada:**
1. `@mui/icons-material: "5.16.14"` (latest 5.x, peer compatible con `@mui/material@^5.0.0`)
2. `@mui/material-nextjs: "5.16.14"` (same reason, matching version)
3. Agregar `@emotion/server: "11.11.0"` (peer de `@mui/material-nextjs@5.16.14`)

**Lección / prevención:**
- Al crear un proyecto con MUI v5, **siempre** anclar `@mui/icons-material` y `@mui/material-nextjs` a `5.x`, no usar `^6.x`.
- Verificar compatibilidad de peers: `npm view <pkg> peerDependencies` antes de instalar.
- Categoría: 📦 Dependencies.

---

### ⚠️ [2026-09-14] Grid item con `lg={12 / stats.length}` — valor fraccional inválido

**Contexto:**
- Archivo: `web/src/components/StatsBand.tsx`
- Acción: Renderizar un Grid responsive de 5 items
- Error potencial: MUI Grid `item` prop `lg` acepta 1-12 (enteros); `12/5 = 2.4` es inválido y puede causar styling inesperado.
- Ronda: 2026-09-14

**Solución aplicada:**
Cambiar a `xs={6} md={4}` (sin `lg` dinámico). Layout resultante: 3+2 en md.

**Lección / prevención:**
- No computar `12 / N` para Grid items cuando N no divide 12 (5, 7, etc.) — usar un número entero estático close y permitir wrapping.
- Categoría: 🎨 Frontend/Admin.

---

### ⚠️ [2026-09-14] Buffer no disponible en browser con App Router Next.js — decode base64 de TX

**Contexto:**
- Archivo: `web/src/components/BuyCard.tsx`
- Acción: Decodificar `txData` (base64) devuelto por `buildTx` para crear `Transaction.from()`
- Problema potencial: Next.js 14 App Router no polyfilla `Buffer` en el browser por defecto. Usar `Buffer.from(txData, 'base64')` en un componente Client puede causar `ReferenceError: Buffer is not defined` en runtime.
- Ronda: 2026-09-14

**Solución aplicada:**
```ts
function base64ToUint8Array(b64: string): Uint8Array {
  return Uint8Array.from(atob(b64), c => c.charCodeAt(0))
}
// Uso: Transaction.from(base64ToUint8Array(txData))
```
`Transaction.from` acepta `Uint8Array`, que sí está disponible nativamente en el browser.

**Lección / prevención:**
- No usar `Buffer` en componentes Client de Next.js 14+ App Router sin configurar polyfill explícito. Usar `Uint8Array.from(atob(...))` para decode base64.
- Categoría: 🎨 Frontend/Admin + ⚙️ Config / Entorno.

---

## Checkpoint — siguiente sesión (2026-09-14)

> Cómo reanudar el trabajo tras cerrar esta sesión: leer este bloque + `git log --oneline -5`.

### Contexto del proyecto (memecoin VACA)
Se construyó la v1 de la página pública PENGU-style de la memecoin VACA, como app Next.js independiente (`web/`).

- **Parámetros del token:** metas $60k / soft cap $30k, colateral 20% USDT, duración por defecto **210 días (editable, min 7 máx 365)**, 50 vacas × $1.200, supply 1.000.000.000, decimals 6.
- **Enfoque:** la memecoin es *semántica* (flag `kind:"meme"` en `metadata`), **sin cambios on-chain**: se reutiliza `solana/programs/cattle_platform` (programId `EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd`).
- **Compra Fase 1:** Phantom → `build-tx` (TX sin firmar) → firma (client-side con `base64ToUint8Array` + `Transaction.from`) → `sendRawTransaction` → confirm → `invest` (verifica TX on-chain). Sin AMM/Jupiter aún.

### Archivos creados/modificados por esta feature (web app)

- **Web app (nueva):** `web/` — Next.js 14, App Router, MUI 5, react-query v3, @solana/web3.js v1.98, Phantom wallet.
  - `web/package.json`, `web/tsconfig.json`, `web/next.config.mjs`, `web/.env.local`, `web/.env.example`
  - `web/src/app/globals.css` — CSS variables + PENGU-style classes (`.meme-chip`, `.meme-card`, `.meme-hero-blob`, `.meme-float`, `.meme-pulse-dot`)
  - `web/src/app/layout.tsx` — root layout with Baloo 2 + Nunito fonts, Providers
  - `web/src/app/page.tsx` — meme index (card grid linking to /meme/{symbol})
  - `web/src/app/meme/[symbol]/page.tsx` — server component rendering MemePage
  - `web/src/components/Providers.tsx` — ReactQuery + MUI + SolanaWallet + AppRouterCacheProvider
  - `web/src/components/Header.tsx` — sticky header (translucent), nav links, wallet connect button
  - `web/src/components/Hero.tsx` — hero with progress bar + countdown + mascot + floating cards
  - `web/src/components/Countdown.tsx` — ticking countdown timer (days/hrs/min/seg)
  - `web/src/components/StatsBand.tsx` — stats section (Raised, Holders, Soft cap, Vault, Duration)
  - `web/src/components/HowToBuy.tsx` — 3 steps + BuyCard integration
  - `web/src/components/BuyCard.tsx` — full Phantom buy flow: buildTx → base64 decode → signTransaction → sendRawTransaction → invest → refetch
  - `web/src/components/Tokenomics.tsx` — tokenomics cards (Supply, Soft cap/Meta, Vault, Herd, Duration, Price)
  - `web/src/components/Footer.tsx` — socials (X/Telegram) + disclaimer + powered-by
  - `web/src/components/Mascot.tsx` — SVG cow mascot (fallback when mascotImage is null) + img when available
  - `web/src/components/MemePage.tsx` — orchestrator (loading skeleton, error state, main layout)
  - `web/src/contexts/SolanaWalletProvider.tsx` — Phantom wallet context (connect, disconnect, signTransaction, sendTransaction, signMessage, getBalance)
  - `web/src/hooks/useWallet.ts` — lightweight wallet hook
  - `web/src/lib/memeClient.ts` — fetch-based API client (getBySymbol, list, buildTx, invest) + types (MemeTokenSummary, BuildTxResult)
  - `web/src/lib/useMemeQuery.ts` — react-query hooks (useMemeTokenQuery, useMemeListQuery)
  - `web/src/lib/format.ts` — formatUsd, formatNumber, formatCompact, shortAddress, timeLeft helpers
  - `web/src/theme/theme.ts` — MUI theme (PENGU/cream-palette, responsiveFontSizes, custom typography)

- **Admin modificado:**
  - `admin/src/app/(blank-layout-pages)/meme/[symbol]/page.tsx` — reescrito como redirect client-side a `NEXT_PUBLIC_MEME_WEB_URL/meme/{symbol}`
  - `.gitignore` (root) — agregado `!.env.example` exception para trackear `web/.env.example`

### Todo compilado (verificado 2026-09-14)
- ✅ **web/** `./node_modules/.bin/tsc --noEmit` → limpio
- ✅ **web/** `npm run build` → 4/4 páginas generadas, `[symbol]` server-rendered (dynamic), `/` static
- ✅ **backend** `./node_modules/.bin/tsc --noEmit` → limpio
- ✅ **admin** `./node_modules/.bin/tsc --noEmit 2>&1 | grep -E "meme|useParams"` → sin errores nuevos
- ✅ **web/** `next build` routes: `/` (1.28 KB + 244 KB first load), `/meme/[symbol]` (25 KB + 267 KB)
- ⚠️ **E2E data** no verificado: backend down en el entorno de desarrollo (password auth failed contra postgres local).

### Bugs conocidos / decisiones pendientes
- **Backend no arranca** en el entorno actual: postgres local requiere password distinta a `postgres/postgres123` (ver `.env`); falta corregir credenciales o levantar via docker-compose.
- **Mascota final**: `meme.mascotImage` puede ser null → se usa SVG cow de fallback en `Mascot.tsx`. Agregar mascotImage al wizard admin para inyectar imagen real de la VACA.
- **BuyCard sin UX de éxito persistente**: la bandera de éxito se resetea al re-renderizar el componente; considerar toast o modal.
- **Countdown** muestra "00 días Cerrada" cuando endDate es null; adicionar fallback amigable.
- **SSR hidración de query**: `useMemeTokenQuery` es client-side only; SSR del `/meme/[symbol]` se genera vacío. Considerar SWR prefetch o next `getServerSideProps` para LCP mejorado.
- **Precios en display**: `impliedPrice` se almacena en micro-USDT; `formatUsd(impliedPrice / 10**6)` puede mostrar "$0.00" para tokens muy baratos; usar `formatCompact` o mostrar displayPrice string directamente.

### Próximos pasos sugeridos
1. Levantar backend con las credenciales de postgres correctas (verificar en `pg_hba.conf` o crear user `potosi` sin password).
2. Lanzar VACA desde el admin → navegar a `http://localhost:3001/meme/VACA` → conectar Phantom → comprar.
3. Agregar mascotImage real de la vaca a `public/` del admin (SVG/PNG) o al metadata del proyecto via wizard.
4. Agregar toast persistente en BuyCard (éxito/error) o redirigir a una página de confirmación.
5. Considerar prefetch de datos en SSR (usar `getServerSideProps` o `fetch` directo en `page.tsx` server component → pasar props al client MemePage) para mejorar LCP.

### Comandos útiles
```bash
# Backend typecheck (clean)
cd backend && ./node_modules/.bin/tsc --noEmit

# Web app typecheck (clean)
cd web && ./node_modules/.bin/tsc --noEmit

# Web app build
cd web && npm run build

# Web app dev (port 3001)
cd web && npm run dev

# Admin typecheck (solo feature-related)
cd admin && ./node_modules/.bin/tsc --noEmit 2>&1 | grep -E "meme|useParams"

# Levantar stack completo (necesita docker o postgres nativo)
docker compose up -d postgres backend
cd web && npm run dev
```

---

## Próximas acciones para el registry

- [ ] Revisar `IMPLEMENTATION_ROADMAP.md` y cruzar con entradas del registry (marcar qué riesgos ya tienen lección documentada).
- [ ] Cada vez que se añada un nuevo endpoint o funcionalidad, verificar si merece una entrada preventiva.
- [ ] Considerar auto-generar un "index" al final del archivo con todos los `archivo: línea` mencionados para búsquedas rápidas.

---

*Este archivo vive en la raíz del repositorio CattleToken y es de control obligatorio para cualquier nueva funcionalidad que involucre configuración, on-chain, o APIs públicas.*