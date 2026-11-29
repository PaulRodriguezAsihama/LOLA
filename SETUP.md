# CattleToken — Guía de puesta en marcha (setup desde cero)

> Documenta cómo levantar el stack completo — postgres, backend, admin y la web pública de memecoins — **desde cero**, tanto con Docker como sin él.
>
> Última actualización: 2026-09-14

---

## 1. Arquitectura y puertos

```
┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│   admin      │      │   backend    │      │   web        │
│  Next.js/MUI │◄────►│ LoopBack 4   │◄────►│ Next.js usu. │
│  admin UI    │      │  REST API    │      │ página meme  │
│  :3000       │      │  :5011       │      │ :3001        │
└──────────────┘      └──────┬───────┘      └──────────────┘
                             │                 (solo consume
                             │                  la API pública)
                       ┌─────▼──────┐       ┌──────────────┐
                       │ postgres   │       │ Solana RPC   │
                       │ :5432      │       │ devnet/main  │
                       └────────────┘       └──────────────┘
```

| Servicio | Tecnología | Puerto | Carpeta |
|----------|-----------|--------|---------|
| PostgreSQL | postgres:16-alpine | 5432 | — (volumen docker) |
| Backend API | LoopBack 4 (Node 20) | 5011 | `backend/` |
| Admin | Next.js 14 + MUI (App Router) | 3000 | `admin/` |
| Web pública memecoin | Next.js 14 (App Router) | 3001 | `web/` |

**Nota sobre la web pública:** el admin enlaza las páginas `/meme/{SYMBOL}` a la app `web/` (variable `NEXT_PUBLIC_MEME_WEB_URL`). Es una app independiente: no comparte puerto ni bundle con el admin.

---

## 2. Prerrequisitos

| Herramienta | Versión mínima | Notas |
|-------------|----------------|-------|
| Node.js | **20 LTS** | Ver «Advertencia Node v25» abajo |
| npm | 9+ | gestiona `backend/` y `web/` |
| pnpm | 8+ | gestiona `admin/` (`pnpm-lock.yaml`) |
| Docker + Compose | Compose ≥ 2.24 | **solo** para las variantes con Docker |

### ⚠️ Advertencia Node v25

> El backend **NO soporta Node.js v25**: el paquete `buffer-equal-constant-time` lanza
> `TypeError: Cannot set property equal of #<Object> which has only a getter`.
> Usa Node 18/20/22 (el contenedor `backend/Dockerfile` usa `node:20-alpine`).

### Redes requeridas

- Solana RPC (para invest on-chain): `https://api.devnet.solana.com` (devnet)
- Puertos libres: `5432`, `5011`, `3000`, `3001`

---

## 3. Archivos de entorno (env) — configuración única por máquina

Todos los `.env` reales están gitignored; primero crea tus copias locales.

```bash
# ── Backend ────────────────────────────────────────────────
cp backend/.env.docker backend/.env          # env base (tracked como .env.docker)
# Opcional: backend/.env.docker.secrets      # secrets → SOLANA_AUTHORITY_SECRET_KEY

# ── Admin ─────────────────────────────────────────────────
cp admin/.env.example admin/.env.local       # luego edita los valores SI apuntan a prod

# ── Web pública ───────────────────────────────────────────
cp web/.env.example web/.env.local
```

### 3.1 Backend — `backend/.env`

| Variable | Valor local recomendado | ¿Por qué importa? |
|----------|-------------------------|-------------------|
| `DB_HOST` / `DB_PORT` | `localhost` / `5432` (o `postgres` en docker) | conexión a la BD |
| `DB_USER` / `DB_PASS` / `DB_NAME` | `postgres` / `postgres123` / `potosi` | credenciales postgres (coinciden con `docker-compose.yml`) |
| `TOKEN_SECRET` | valor aleatorio | JWT de la API |
| `SOLANA_RPC_URL` | `https://api.devnet.solana.com` | RPC para operaciones on-chain |
| `SOLANA_PROGRAM_ID` | `EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd` | programa reutilizado del memecoin |

### 3.2 Backend — `backend/.env.docker.secrets` (obligatorio para comprar)

Para que **`build-tx` e `invest` funcionen**, el backend necesita la authority on-chain.
Sin ella, ambos endpoints responden **503 Service Unavailable**.

```
SOLANA_AUTHORITY_SECRET_KEY=<base58-private-key>
```

### 3.3 Admin — `admin/.env.local`

```bash
NEXT_PUBLIC_REST_API_ENDPOINT="http://localhost:5011/"
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
NEXT_PUBLIC_SOLANA_SIGNER_ADDRESS=<puberkey-del-firmante>
NEXT_PUBLIC_MEME_WEB_URL=http://localhost:3001
NEXTAUTH_BASEPATH=/api/auth
NEXTAUTH_URL=http://localhost:3000/api/auth
NEXTAUTH_SECRET=dev-secret-change-in-production
```

### 3.4 Web — `web/.env.local`

```bash
NEXT_PUBLIC_REST_API_ENDPOINT="http://localhost:5011/"
# NEXT_PUBLIC_SOLANA_RPC_URL="https://api.devnet.solana.com"   # opcional
# NEXT_PUBLIC_POLLAR_API_KEY="pub_testnet_..."                 # opcional, ver docs/POLLAR.md
```

Con `NEXT_PUBLIC_POLLAR_API_KEY` la web ofrece, además de Phantom, entrar con email o Google
y comprar con una billetera Solana de Pollar. La configuración del dashboard está en
[docs/POLLAR.md](docs/POLLAR.md).

---

## 4. Variantes de inicio

> Elige según tu máquina. La **«B»** (Docker solo para infra) es la más cómoda en
> desarrollo: BD y backend corren limpios en contenedores y los dos frontend en
> hot-reload nativo.

### Variante A — Todo en Docker (infra + admin), web nativa

Infra (`docker-compose.yml`) levanta **PostgreSQL, backend y Mailpit** y ejecuta la migración
automáticamente al arrancar (`node dist/migrate && node dist/index.js`).

```bash
# 1. Infra + backend
docker compose up -d --build postgres backend

# 2. Admin (build dentro de un contenedor)
docker compose -f docker-compose.admin.yml up -d --build

# 3. Web pública (todavía no tiene servicio docker: se corre nativa)
cd web && npm install && npm run dev
```

> El container del admin toma los valores de `NEXT_PUBLIC_REST_API_ENDPOINT` desde
> `docker-compose.admin.yml` (args del build). Si cambias de entorno, actualiza el
> `build.args`.

### Variante B — Docker solo para infra, frontends nativos (recomendada en dev)

```bash
# 1. Solo postgres + backend en contenedores (con migraciones automáticas)
docker compose up -d --build postgres backend
# logs: docker compose logs -f backend

# 2. Admin nativo (hot-reload)
cd admin
pnpm install
pnpm dev                        # → http://localhost:3000

# 3. Web pública nativa (hot-reload)
cd ../web
npm install
npm run dev                     # → http://localhost:3001
```

### Variante C — Todo nativo (sin Docker)

Requiere un PostgreSQL local accesible.

```bash
# 0. Asegurar postgres local con la base "potosi" y el user/pass del .env
#    (ejemplo con el superusuario del sistema):
sudo -u postgres psql <<'SQL'
CREATE ROLE postgres WITH LOGIN SUPERUSER PASSWORD 'postgres123';
CREATE DATABASE potosi OWNER postgres;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
SQL

# 1. Backend
cd backend
npm install
npm run build                   # compila TypeScript → dist/
npm run migrate                 # crea/actualiza el esquema (suma a migrateSchema)
npm start                       # → http://localhost:5011

# 2. Admin
cd ../admin
pnpm install
pnpm dev                        # → http://localhost:3000

# 3. Web pública
cd ../web
npm install
npm run dev                     # → http://localhost:3001
```

> `npm start` en backend ejecuta `prestart` → `npm run rebuild` (clean + build).
> Si solo quieres arrancar sin recompilar: `node -r source-map-support/register .` (equivalente a `node .`).

---

## 5. Usuario administrador (login en el admin)

El backend **no crea el superusuario automáticamente**. Crea el primero así:

```bash
# Nativo (requiere haber compilado: npm run build)
cd backend && node dist/scripts/create-superadmin

# Docker
docker exec -it cattletoken-backend node dist/scripts/create-superadmin
```

Genera:

- **Email:** `super@cattletoken.local` (o el valor de `SUPERADMIN_EMAIL`)
- **Password:** la de `SUPERADMIN_PASSWORD`; si no la defines, el script genera una aleatoria y la muestra **una sola vez** en consola.

```bash
# Ejemplo con contraseña elegida
docker exec -it -e SUPERADMIN_PASSWORD='tu-clave' cattletoken-backend node dist/scripts/create-superadmin
```

> El repositorio es público: no escribas contraseñas en el código ni en este archivo.

---

## 6. Verificación del arranque

```bash
# Backend (debe responder el ping)
curl http://localhost:5011/ping

# API pública de memecoins
curl http://localhost:5011/public/meme-tokens
curl http://localhost:5011/public/meme-tokens/VACA

# Admin
open http://localhost:3000
# Web pública
open http://localhost:3001
# Swagger/OpenAPI del backend (si el REST explorer está habilitado)
open http://localhost:5011/explorer
```

---

## 7. Flujo memecoin de punta a punta (VACA)

1. Asegura `SOLANA_AUTHORITY_SECRET_KEY` en `backend/.env.docker.secrets` (o el backend
   devuelve 503 en `build-tx` / `invest`).
2. Crea el **template de campaña** y el **platform registry** (según
   `POST /platform-registry/initialize` o el endpoint de templates).
3. En el admin (`http://localhost:3000`): lanza VACA desde *Dashboards → Memecoins → Create*.
4. Abre `http://localhost:3001/meme/VACA` (el admin enlaza aquí vía `NEXT_PUBLIC_MEME_WEB_URL`).
5. Conecta Phantom → elige monto → *Invest*: `build-tx` → firma → `sendRawTransaction`
   → `invest` (verifica la TX on-chain).

> Si `build-tx` responde **422 Unprocessable Entity** con "Payment mint is not configured",
> falta setear `collateralMint` (USDT) en la campaña.

---

## 8. Solución de problemas

| Síntoma | Causa probable | Solución |
|---------|----------------|----------|
| `password authentication failed for user "postgres"` | postgres local con otra password | Usa la Variante A/B (docker `trust`) o alinea `.env` con tu postgres local |
| Backend no responde en 5011 | no compiló `dist/` o DB caída | `npm run build && npm run migrate && npm start`; revisa `docker compose logs backend` |
| Admin: error de build por deps legacy (`react-perfect-scrollbar`, `<Link>` en user-profile) | template vuexy heredado | Errores pre-existentes, no de la feature; filtralos con `tsc --noEmit 2>&1 \| grep -E "meme\|useParams"` |
| `build-tx` / `invest` → 503 | falta `SOLANA_AUTHORITY_SECRET_KEY` | Crea `backend/.env.docker.secrets` y reinicia el backend |
| `build-tx` → 422 | `collateralMint` no configurado en la campaña | Configúralo en el wizard / datos de la campaña |
| `Cannot set property equal of #<Object>` al arrancar backend | Node v25 | Usa Node 20 LTS o contenedor docker |
| Web pública no carga datos | backend caído o URL mal configurada | `curl http://localhost:5011/public/meme-tokens`; revisa `web/.env.local` |
| Archivo raro `#docker-compose.admin.yml#` en la raíz | copia de seguridad/backup manual | Puede borrarse; no es usado por docker compose |

---

## 9. Cheatsheet de comandos

```bash
# ── Docker ────────────────────────────────────────────────
docker compose up -d --build postgres backend       # infra en segundo plano
docker compose -f docker-compose.admin.yml up -d --build   # admin en contenedor
docker compose logs -f backend
docker compose down                                  # apaga todo
docker compose down -v                               # apaga + borra volúmenes (DB incluida)

# ── Nativo ───────────────────────────────────────────────
cd backend && npm install && npm run build && npm run migrate && npm start
cd admin   && pnpm install && pnpm dev
cd web     && npm install && npm run dev

# ── Typechecks ───────────────────────────────────────────
cd backend && ./node_modules/.bin/tsc --noEmit
cd admin   && ./node_modules/.bin/tsc --noEmit 2>&1 | grep -E "meme|useParams"
cd web     && ./node_modules/.bin/tsc --noEmit

# ── Superuser ────────────────────────────────────────────
cd backend && node dist/scripts/create-superadmin
# o
docker exec -it cattletoken-backend node dist/scripts/create-superadmin

# ── Comprobaciones ───────────────────────────────────────
curl http://localhost:5011/ping
curl http://localhost:5011/public/meme-tokens
curl http://localhost:5011/public/meme-tokens/VACA
```

---

*Guías relacionadas: `docs/deploy-runbook.md` (despliegue + E2E), `backend/DEVELOPING.md`, `ERRORS_REGISTRY.md` (lecciones aprendidas).*