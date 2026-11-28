#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Sets up local environment variables for CattleToken E2E tests and Docker.
.DESCRIPTION
    Loads environment variables from .env files and exports them for the current session.
    Run this before executing Playwright E2E tests or starting Docker services.
.PARAMETER E2E
    Load E2E test environment variables (default if no switch provided).
.PARAMETER Docker
    Load Docker environment variables (for local debugging outside Docker).
.EXAMPLE
    .\scripts\setup-local-env.ps1
    Loads E2E env vars and prints a summary.
.NOTES
    Author: Operations
    Date:   2026-07-11
#>

param(
    [switch]$E2E,
    [switch]$Docker
)

# Default to E2E if no switch provided
if (-not $E2E -and -not $Docker) {
    $E2E = $true
}

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Split-Path -Parent $scriptDir

function Load-EnvFile {
    param([string]$Path)
    if (-not (Test-Path $Path)) {
        Write-Warning "File not found: $Path"
        return $false
    }
    Get-Content $Path | Where-Object {
        $_ -match '^[A-Za-z_][A-Za-z0-9_]*\=' -and $_ -notmatch '^\s*#'
    } | ForEach-Object {
        $parts = $_ -split '=', 2
        $name = $parts[0].Trim()
        $value = $parts[1].Trim()
        # Remove surrounding quotes if present
        $value = $value -replace '^["'']|["'']$', ''
        Set-Item -Path "env:$name" -Value $value
    }
    Write-Host "  ✅ Loaded: $Path" -ForegroundColor Green
    return $true
}

Write-Host "╔════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   CattleToken Environment Setup        ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

if ($E2E) {
    Write-Host "📋 Loading E2E Test Environment..." -ForegroundColor Yellow
    $e2eEnv = Join-Path $repoRoot "admin\e2e\.env"
    Load-EnvFile -Path $e2eEnv

    # Set ANCHOR_PROGRAM_ID if not in .env
    if (-not $env:ANCHOR_PROGRAM_ID) {
        $env:ANCHOR_PROGRAM_ID = 'EnY7NDyimrB7BrUjZy5yqvJgBgEQEY1TorvnLKNFbrqd'
        Write-Host "  ℹ️  Set: ANCHOR_PROGRAM_ID = $env:ANCHOR_PROGRAM_ID" -ForegroundColor Gray
    }

    # Verify critical vars
    $critical = @('SOLANA_RPC_URL', 'SOLANA_PROGRAM_ID', 'TEST_GOVERNANCE_SECRET')
    $missing = @()
    foreach ($var in $critical) {
        if (-not (Get-Item "env:$var" -ErrorAction SilentlyContinue)) {
            $missing += $var
        }
    }
    if ($missing.Count -gt 0) {
        Write-Host "  ⚠️  MISSING CRITICAL VARS: $($missing -join ', ')" -ForegroundColor Red
    }
}

if ($Docker) {
    Write-Host "🐳 Loading Docker Environment..." -ForegroundColor Yellow
    $dockerEnv = Join-Path $repoRoot "backend\.env.docker"
    Load-EnvFile -Path $dockerEnv

    $dockerSecrets = Join-Path $repoRoot "backend\.env.docker.secrets"
    Load-EnvFile -Path $dockerSecrets
}

Write-Host ""
Write-Host "📊 Environment Summary:" -ForegroundColor Cyan
Write-Host "  SOLANA_NETWORK:     $env:SOLANA_NETWORK" -ForegroundColor Gray
Write-Host "  SOLANA_RPC_URL:     $env:SOLANA_RPC_URL" -ForegroundColor Gray
Write-Host "  SOLANA_PROGRAM_ID:  $env:SOLANA_PROGRAM_ID" -ForegroundColor Gray
Write-Host "  SOLANA_USDT_MINT:   $env:SOLANA_USDT_MINT" -ForegroundColor Gray
Write-Host "  ANCHOR_PROGRAM_ID:  $env:ANCHOR_PROGRAM_ID" -ForegroundColor Gray

if ($env:TEST_GOVERNANCE_SECRET) {
    Write-Host "  Governance Wallet:  ✅ Configured" -ForegroundColor Green
} else {
    Write-Host "  Governance Wallet:  ❌ MISSING" -ForegroundColor Red
}

Write-Host ""
Write-Host "✅ Environment setup complete." -ForegroundColor Green
Write-Host "ℹ️  Run E2E tests with: npx playwright test --config=e2e/playwright.config.ts" -ForegroundColor Cyan
