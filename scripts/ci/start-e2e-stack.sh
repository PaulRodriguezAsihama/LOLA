#!/usr/bin/env bash
# Levanta lo que necesitan los E2E de Playwright en GitHub Actions:
#   1. Postgres: extensión uuid-ossp (postgres-init/01-init.sql) + esquema.
#   2. Backend en :5011 (compila si no hay dist/).
#   3. Usuario admin de los E2E (ADMIN_EMAIL / ADMIN_PASSWORD) con rol SUPER.
#   4. Panel admin (Next.js) en :3000.
#
# Uso (desde la raíz del repo): bash scripts/ci/start-e2e-stack.sh
# No reemplaza los secretos de devnet: sin wallets con saldo, los escenarios
# que firman transacciones van a fallar igual.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
export PGHOST="${DB_HOST:-localhost}" PGPORT="${DB_PORT:-5432}" PGUSER="${DB_USER:-postgres}"
export PGPASSWORD="${DB_PASS:-postgres123}" PGDATABASE="${DB_NAME:-potosi}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@cattle-token.com}"
# Mismo valor por defecto que admin/e2e/api/auth.api.ts
ADMIN_PASSWORD="${ADMIN_PASSWORD:-Admin123!}"

wait_for() {
  local url="$1" name="$2" tries="${3:-60}"
  for _ in $(seq 1 "$tries"); do
    if curl -fsS -o /dev/null "$url"; then echo "✓ $name listo ($url)"; return 0; fi
    sleep 2
  done
  echo "✗ $name no respondió en $url" >&2
  return 1
}

echo "── Postgres"
psql -v ON_ERROR_STOP=1 -f "$ROOT/postgres-init/01-init.sql"

echo "── Backend"
cd "$ROOT/backend"
if [ ! -d dist ]; then npm ci && npm run build; fi
node dist/migrate
nohup node dist/index.js > "$ROOT/backend.log" 2>&1 &
wait_for "http://localhost:${PORT:-5011}/ping" "backend" || { tail -50 "$ROOT/backend.log"; exit 1; }

echo "── Usuario admin de E2E ($ADMIN_EMAIL)"
# El signup es público; el correo de verificación falla sin SMTP pero no bloquea.
curl -sS -o /dev/null -w "signup HTTP %{http_code}\n" -X POST "http://localhost:${PORT:-5011}/users/signup" \
  -H 'content-type: application/json' \
  --data "$(printf '{"email":"%s","password":"%s"}' "$ADMIN_EMAIL" "$ADMIN_PASSWORD")"
# Por stdin (no -c) para que psql interpole :'email' de forma segura.
echo "UPDATE \"user\" SET role = 'SUPER', emailverified = true WHERE email = :'email';" \
  | psql -v ON_ERROR_STOP=1 -v email="$ADMIN_EMAIL" \
  | grep -q "UPDATE 1" || { echo "✗ No se pudo promover $ADMIN_EMAIL" >&2; exit 1; }

echo "── Panel admin"
cd "$ROOT/admin"
export NEXT_PUBLIC_REST_API_ENDPOINT="http://localhost:${PORT:-5011}/"
export NEXT_PUBLIC_SOLANA_RPC_URL="${SOLANA_DEVNET_RPC:-https://api.devnet.solana.com}"
export NEXT_TELEMETRY_DISABLED=1
npm run build
nohup npm run start -- -p 3000 > "$ROOT/admin.log" 2>&1 &
wait_for "http://localhost:3000" "admin" || { tail -50 "$ROOT/admin.log"; exit 1; }
