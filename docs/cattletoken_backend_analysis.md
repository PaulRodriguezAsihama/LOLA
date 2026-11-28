> Documento histórico de la migración. Describe componentes del proyecto anterior y decisiones de esa etapa. Para iniciar el fork actual, consulta el [README](../README.md).

# CattleToken Backend Architecture Analysis

## Current Chain: Optimism (EVM)
- **Dev:** OPT_SEPOLIA (testnet)
- **Prod:** OPT_MAINNET
- **Provider:** Alchemy SDK v6
- **Key dependency:** ethers.js v6.13.4

## Blockchain Integration Layer
**Services:**
- `ContractService` (base, manages Alchemy + Wallet + Contract interactions)
- `CampaignContractService` (campaign creation & management)
- `ProjectContractService` (project + token creation)
- `WalletContractService` (token approvals, balance queries)

**Smart Contracts (ABIs):**
- project-factory.json: creates projects (tokens)
- equity-campaign.json: permanent campaigns with profit sharing
- temporal-campaign.json: time-bound campaigns
- base-campaign.json: base campaign logic
- campaign-factory.json: creates campaigns
- erc20.json: token operations

## Key Operations
**Campaign Lifecycle:**
1. createCampaign() → deploys Equity or Temporal contract
2. initializeTemporalCampaign() / initializeEquityCampaign()
3. getCampaignData(), updateCampaignDates(), cancelCampaign()

**Project/Token Lifecycle:**
1. createProject(name, symbol, supply) → deploys ERC20 + Project contract
2. getProjectToken(), getProjectTokenData()
3. addCampaign(projectAddress, campaignAddress, tokens, isTemporal)

**Wallet Operations:**
- approve(contractAddress, tokenAddress, key, amount)
- getBalance(tokenAddresses[], walletAddress)

## Database Models
- Campaign: name, description, tokenSupply, startDate, endDate, contractAddress
- Project: headerTitle, description, state, tokenAddress, contractAddress
- Token: name, ticker, supply, price, decimals, burnable
- Payment: amount, dueDate, status
- PeriodicPayment: profitability, periodNum, paymentDateRange

## Backend Endpoints
- PATCH /campaigns/{id} (update campaign dates if NOT_STARTED)
- GET /projects
- GET /projects/:id
- POST /projects (create project → createProject contract call)
- PATCH /tokens/{id} (update token data)
- Campaign & payment management endpoints

## Authentication & Authorization
- JWT-based (@loopback/authentication-jwt)
- Roles: SUPER, ADM (contract operations), USER
- Private keys stored in AWS Secrets Manager (AwsManagerService)

## Data Flow Issues & Constraints
1. **Private key management:** Retrieved from AWS per transaction (not ideal for speed)
2. **Transaction monitoring:** Uses Alchemy only, no indexing service
3. **Event parsing:** Manual event extraction from transaction receipts
4. **State sync:** Backend DB must be manually updated after contract calls
