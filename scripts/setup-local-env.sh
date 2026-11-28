#!/usr/bin/env bash
# ============================================================================
# CattleToken — Local Environment Setup (Linux/Mac)
# ============================================================================
# Loads environment variables from .env files for E2E tests and Docker.
#
# Usage:
#   source scripts/setup-local-env.sh          # Load E2E env vars (default)
#   source scripts/setup-local-env.sh --e2e    # Load E2E env vars
#   source scripts/setup-local-env.sh --docker # Load Docker env vars
#   source scripts/setup-local-env.sh --all    # Load both
#
# NOTE: Must be SOURCED, not executed, to set vars in current shell:
#   ✅ source scripts/setup-local-env.sh
#   ❌ bash scripts/setup-local-env.sh
# ============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(dirname "$SCRIPT_DIR")"

MODE="${1:---e2e}"
set -a  # Auto-export all vars

load_env_file() {
    local path="$1"
    if [ ! -f "$path" ]; then
        echo "  ⚠️  File not found: $path" >&2
        return 1
    fi
    # shellcheck disable=SC2046
    export $(grep -v '^\s*#' "$path" | grep -E '^[A-Za-z_][A-Za-z0-9_]*=' | xargs)
    echo "  ✅ Loaded: $path"
}

echo "╔════════════════════════════════════════╗"
echo "║   CattleToken Environment Setup        ║"
echo "╚════════════════════════════════════════╝"
echo ""

case "$MODE" in
    --e2e|--e2e-only)
        echo "📋 Loading E2E Test Environment..."
        load_env_file "$REPO_ROOT/admin/e2e/.env"
        ;;
    --docker|--docker-only)
        echo "🐳 Loading Docker Environment..."
        load_env_file "$REPO_ROOT/backend/.env.docker"
        load_env_file "$REPO_ROOT/backend/.env.docker.secrets"
        ;;
    --all)
        echo "📋 Loading E2E Test Environment..."
        load_env_file "$REPO_ROOT/admin/e2e/.env"
        echo "🐳 Loading Docker Environment..."
        load_env_file "$REPO_ROOT/backend/.env.docker"
        load_env_file "$REPO_ROOT/backend/.env.docker.secrets"
        ;;
    *)
        echo "Usage: source $0 [--e2e|--docker|--all]"
        echo "Defaulting to --e2e"
        load_env_file "$REPO_ROOT/admin/e2e/.env"
        ;;
esac

# Set ANCHOR_PROGRAM_ID if not in .env
if [ -z "$ANCHOR_PROGRAM_ID" ]; then
    export ANCHOR_PROGRAM_ID="EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd"
    echo "  ℹ️  Set: ANCHOR_PROGRAM_ID = $ANCHOR_PROGRAM_ID"
fi

set +a

echo ""
echo "📊 Environment Summary:"
echo "  SOLANA_NETWORK:     ${SOLANA_NETWORK:-<not set>}"
echo "  SOLANA_RPC_URL:     ${SOLANA_RPC_URL:-<not set>}"
echo "  SOLANA_PROGRAM_ID:  ${SOLANA_PROGRAM_ID:-<not set>}"
echo "  SOLANA_USDT_MINT:   ${SOLANA_USDT_MINT:-<not set>}"
echo "  ANCHOR_PROGRAM_ID:  ${ANCHOR_PROGRAM_ID:-<not set>}"

if [ -n "$TEST_GOVERNANCE_SECRET" ]; then
    echo "  Governance Wallet:  ✅ Configured"
else
    echo "  Governance Wallet:  ❌ MISSING"
fi

echo ""
echo "✅ Environment setup complete."
echo "ℹ️  Run E2E tests with: npx playwright test --config=e2e/playwright.config.ts"
