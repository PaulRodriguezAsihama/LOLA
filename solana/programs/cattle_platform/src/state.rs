use anchor_lang::prelude::*;

// ---------------------------------------------------------------------------
// Canonical PDA seeds. MUST match the backend helper in
// backend/src/solana/pda.ts (PublicKey.findProgramAddressSync(seeds, PROGRAM_ID)).
// ---------------------------------------------------------------------------
pub const PLATFORM_SEED: &[u8] = b"platform_registry";
pub const POLICY_SEED: &[u8] = b"policy_registry";
pub const TEMPLATE_SEED: &[u8] = b"template_registry";
pub const PROJECT_SEED: &[u8] = b"project";
pub const MINT_SEED: &[u8] = b"mint";
pub const METADATA_SEED: &[u8] = b"metadata";
pub const CAMPAIGN_SEED: &[u8] = b"campaign";
pub const CAMPAIGN_POLICY_SEED: &[u8] = b"campaign_policy";
pub const VAULT_SEED: &[u8] = b"vault";
pub const VAULT_AUTHORITY_SEED: &[u8] = b"vault_authority";
pub const STATS_SEED: &[u8] = b"stats";
pub const POSITION_SEED: &[u8] = b"position";
pub const CLAIM_SEED: &[u8] = b"claim";
pub const SCHEDULE_SEED: &[u8] = b"schedule";
pub const VESTING_SEED: &[u8] = b"vesting";
pub const VESTING_STATE_SEED: &[u8] = b"vesting_state";
pub const SCHEDULE_CLAIM_SEED: &[u8] = b"schedule_claim";

// ---------------------------------------------------------------------------
// Enums (mirror the EVM logic from BaseCampaign.sol / TemporalCampaign.sol)
// ---------------------------------------------------------------------------
#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq, InitSpace)]
pub enum PlatformState {
    Active,
    Paused,
    Maintenance,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq, InitSpace)]
pub enum CampaignState {
    Draft,
    CollateralPending,
    Active,
    PartialSuccess,
    Success,
    SettlementPending,
    Settled,
    Failed,
    Cancelled,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq, InitSpace)]
pub enum ProjectType {
    RealEstateResidential,
    RealEstateCommercial,
    RealEstateLand,
    CattleShortTerm,
    CattleLongTerm,
}

// ---------------------------------------------------------------------------
// Accounts
// ---------------------------------------------------------------------------
#[account]
#[derive(InitSpace)]
pub struct PlatformRegistry {
    pub governance_authority: Pubkey,
    pub operations_authority: Pubkey,
    pub treasury_authority: Pubkey,
    pub default_collateral_mint: Pubkey,
    pub default_soft_cap_bps: u16,
    pub default_hard_cap_bps: u16,
    pub default_investment_mode: u8, // 0 = public, 1 = whitelist
    pub platform_state: PlatformState,
    pub policy_version: u32,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct PolicyRegistry {
    pub bump: u8,
    pub count: u32,
}

#[account]
#[derive(InitSpace)]
pub struct Policy {
    pub policy_id: u32,
    pub version: u32,
    pub kind: u8, // 0 funding, 1 collateral, 2 fail, 3 return, 4 access, 5 closure
    pub active: bool,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct TemplateRegistry {
    pub bump: u8,
    pub count: u32,
}

#[account]
#[derive(InitSpace)]
pub struct Template {
    pub template_id: u32,
    #[max_len(32)]
    pub name: String,
    pub policy_id: u32,
    pub policy_version: u32,
    pub active: bool,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Project {
    #[max_len(32)]
    pub project_id: String,
    #[max_len(64)]
    pub name: String,
    #[max_len(10)]
    pub symbol: String,
    pub supply: u64,
    pub decimals: u8,
    pub authority: Pubkey,
    pub status: u8, // 0 active, 1 paused, 2 closed
    #[max_len(32)]
    pub platform_id: String,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct ProjectMetadata {
    #[max_len(32)]
    pub project_id: String,
    #[max_len(200)]
    pub uri: String,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Campaign {
    #[max_len(32)]
    pub campaign_id: String,
    #[max_len(32)]
    pub project_id: String,
    pub template_id: u32,
    #[max_len(64)]
    pub name: String,
    pub funding_goal: u64,
    pub min_funding_goal: u64,
    pub start_date: i64,
    pub end_date: i64,
    pub state: CampaignState,
    pub authority: Pubkey,
    #[max_len(32)]
    pub platform_id: String,
    pub collateral_amount: u64,
    pub collateral_deposited: u64,
    pub is_collateral_locked: bool,
    pub total_raised: u64,
    pub token_price: u64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct CampaignStats {
    #[max_len(32)]
    pub campaign_id: String,
    pub capital_remaining: u64,
    pub distributable: u64, // USDT available for claims after settlement
    pub investors_count: u32,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct CampaignSchedule {
    #[max_len(32)]
    pub campaign_id: String,
    pub index: u32,
    pub payment_timestamp: i64,
    pub capital_percentage: u16,
    pub interest_percentage: u16,
    pub is_paid: bool,
    pub schedule_updates_count: u8, // max 3 (TemporalCampaign.sol:87)
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct InvestorPosition {
    #[max_len(32)]
    pub campaign_id: String,
    pub investor: Pubkey,
    pub amount: u64, // USDT invested
    pub debt: u64,   // proportional USDT owed (computed at settle/claim)
    pub token_mint: Pubkey,
    pub status: u8,  // 0 pending, 1 confirmed, 2 claimed, 3 refunded
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Vesting {
    #[max_len(32)]
    pub campaign_id: String,
    pub investor: Pubkey,
    pub mint: Pubkey,
    pub amount: u64,
    pub release_date: i64, // lockEndDate / category due date
    pub released: bool,
    pub bump: u8,
}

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
