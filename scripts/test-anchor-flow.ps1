$token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjBhYzllODY1LTNkZjktNGY3MS1hYjRhLWVlODEwNTdiODQ1ZSIsIm5hbWUiOm51bGwsImVtYWlsIjoiYWRtaW5AY2F0dGxlLXRva2VuLmNvbSIsInJvbGUiOiJTVVBFUiIsInR5cGUiOiJTVVBFUiIsImlhdCI6MTc4Mzk3MjE1NiwiZXhwIjoxNzg0MDU4NTU2fQ.X56MuAuLjQf0OPPiWem1U5KzbHEe5h2bxmNhgEJkCjg"

function Call-Api($method, $uri, $body) {
  try {
    $r = Invoke-RestMethod -Uri $uri -Method $method -Body $body -ContentType "application/json" -Headers @{Authorization="Bearer $token"}
    return $r
  } catch {
    Write-Host "ERROR [$method $uri]: $($_.ErrorDetails.Message)"
    return $null
  }
}

# STEP 1: Create Project (skip if already exists, use existing projectId)
Write-Host "=== STEP 1: CREATE PROJECT ==="
$projectBody = '{"name":"Anchor Flow Test","symbol":"AFT2","supply":2000000,"decimals":9,"authority":"G4dth2UBqerBKCezZZJH36UoV2RFU7nb72XtGVMLErFx","platformId":"platform-001","collateralMint":"2JbicsT1gVwRdUJwsfChQowUYHJMwvGKE5EwD1CbZffA","tokenPrice":1}'
$project = Call-Api -method Post -uri "http://localhost:5011/solana-projects" -body $projectBody
if ($project) {
  Write-Host "PROJECT: projectId=$($project.projectId) projectPda=$($project.projectPda) mintPda=$($project.mintPda)"
  $projectId = $project.projectId
  $projectPda = $project.projectPda
  $mintPda = $project.mintPda
} else {
  Write-Host "Project may already exist, listing..."
  $projects = Call-Api -method Get -uri "http://localhost:5011/solana-projects" -body $null
  $existing = $projects | Where-Object { $_.symbol -eq "AFT2" } | Select-Object -First 1
  if ($existing) {
    Write-Host "EXISTING PROJECT: projectId=$($existing.projectId) projectPda=$($existing.projectPda)"
    $projectId = $existing.projectId
    $projectPda = $existing.projectPda
    $mintPda = $existing.mintPda
  }
}

# STEP 2: Create Campaign
Write-Host "=== STEP 2: CREATE CAMPAIGN ==="
$campaignBody = '{"projectId":"solana-project_8bb0c5c0608db8b5e","templateId":"equity-standard","name":"Anchor Flow Campaign v2","description":"Full Anchor flow test","fundingGoal":800000,"minFundingGoal":400000,"startDate":"2026-07-13T00:00:00Z","endDate":"2026-09-13T00:00:00Z","authority":"G4dth2UBqerBKCezZZJH36UoV2RFU7nb72XtGVMLErFx","platformId":"platform-001","collateralMint":"2JbicsT1gVwRdUJwsfChQowUYHJMwvGKE5EwD1CbZffA","collateralAmount":50000,"tokenPrice":1}'
$campaign = Call-Api -method Post -uri "http://localhost:5011/solana-campaigns" -body $campaignBody
if ($campaign) {
  Write-Host "CAMPAIGN: campaignId=$($campaign.campaignId) campaignPda=$($campaign.campaignPda) vaultPda=$($campaign.vaultPda)"
  $campaignId = $campaign.campaignId
  $vaultPda = $campaign.vaultPda
} else {
  Write-Host "Let's try with a unique name..."
  $ts = [DateTimeOffset]::Now.ToUnixTimeMilliseconds()
  $campaignBody2 = '{"projectId":"solana-project_8bb0c5c0608db8b5e","templateId":"equity-standard","name":"AFC-v2-' + $ts + '","description":"Full Anchor flow test","fundingGoal":800000,"minFundingGoal":400000,"startDate":"2026-07-13T00:00:00Z","endDate":"2026-09-13T00:00:00Z","authority":"G4dth2UBqerBKCezZZJH36UoV2RFU7nb72XtGVMLErFx","platformId":"platform-001","collateralMint":"2JbicsT1gVwRdUJwsfChQowUYHJMwvGKE5EwD1CbZffA","collateralAmount":50000,"tokenPrice":1}'
  $campaign = Call-Api -method Post -uri "http://localhost:5011/solana-campaigns" -body $campaignBody2
  if ($campaign) {
    Write-Host "CAMPAIGN: campaignId=$($campaign.campaignId) campaignPda=$($campaign.campaignPda) vaultPda=$($campaign.vaultPda)"
    $campaignId = $campaign.campaignId
    $vaultPda = $campaign.vaultPda
  }
}

if (-not $campaignId) {
  Write-Host "Cannot continue without campaign. Exiting."
  exit 1
}

# STEP 3: Deposit Collateral
Write-Host "=== STEP 3: DEPOSIT COLLATERAL ==="
$collateralBody = '{"campaignId":"' + $campaignId + '","depositor":"G4dth2UBqerBKCezZZJH36UoV2RFU7nb72XtGVMLErFx","amount":50000,"collateralMint":"2JbicsT1gVwRdUJwsfChQowUYHJMwvGKE5EwD1CbZffA"}'
$collateral = Call-Api -method Post -uri "http://localhost:5011/solana-collateral/deposit" -body $collateralBody
if ($collateral) {
  Write-Host "COLLATERAL: depositId=$($collateral.depositId) txSignature=$($collateral.txSignature)"
  $depositId = $collateral.depositId
} else {
  Write-Host "Collateral deposit failed."
  exit 1
}

# STEP 4: Activate Campaign
Write-Host "=== STEP 4: ACTIVATE CAMPAIGN ==="
$activateBody = '{"state":"active"}'
$activate = Call-Api -method Patch -uri "http://localhost:5011/solana-campaigns/$campaignId/state" -body $activateBody
if ($activate) {
  Write-Host "CAMPAIGN ACTIVATED: $campaignId"
} else {
  Write-Host "Activation may have partially failed."
}

# STEP 5: Invest
Write-Host "=== STEP 5: INVEST ==="
$investBody = '{"campaignId":"' + $campaignId + '","investor":"G4dth2UBqerBKCezZZJH36UoV2RFU7nb72XtGVMLErFx","amount":100000,"tokenMint":"2JbicsT1gVwRdUJwsfChQowUYHJMwvGKE5EwD1CbZffA"}'
$investment = Call-Api -method Post -uri "http://localhost:5011/solana-investments/invest" -body $investBody
if ($investment) {
  Write-Host "INVESTMENT: investmentId=$($investment.investmentId) txSignature=$($investment.txSignature)"
}

Write-Host "=== DONE ==="
