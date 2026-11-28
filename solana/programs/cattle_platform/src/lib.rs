use anchor_lang::prelude::*;
use anchor_spl::token::{self, MintTo, Transfer, Token, Mint, TokenAccount};
use crate::state::*;
use crate::errors::*;
use crate::events::*;
use crate::platform::*;

pub mod state;
pub mod errors;
pub mod events;
pub mod platform;

declare_id!("BahSaXBBax99awaWDW9TibDLMUf9xwVU3rPpRmg7uFsR");

// =========================================================================
// Helper: map CampaignState to u8 for event emission
// =========================================================================
fn cs(s: &CampaignState) -> u8 {
    match s {
        CampaignState::Draft => 0,
        CampaignState::CollateralPending => 1,
        CampaignState::Active => 2,
        CampaignState::PartialSuccess => 3,
        CampaignState::Success => 4,
        CampaignState::SettlementPending => 5,
        CampaignState::Settled => 6,
        CampaignState::Failed => 7,
        CampaignState::Cancelled => 8,
    }
}

// =========================================================================
// All #[derive(Accounts)] structs at crate root so Anchor 0.30.1's #[program]
// macro can resolve `crate::__client_accounts_*` references.
// =========================================================================

#[derive(Accounts)]
pub struct InitializePlatform<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(
        init,
        payer = authority,
        space = 8 + PlatformRegistry::INIT_SPACE,
        seeds = [PLATFORM_SEED],
        bump,
    )]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(
        init,
        payer = authority,
        space = 8 + PolicyRegistry::INIT_SPACE,
        seeds = [POLICY_SEED],
        bump,
    )]
    pub policy_registry: Box<Account<'info, PolicyRegistry>>,
    #[account(
        init,
        payer = authority,
        space = 8 + TemplateRegistry::INIT_SPACE,
        seeds = [TEMPLATE_SEED],
        bump,
    )]
    pub template_registry: Box<Account<'info, TemplateRegistry>>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct MutatePlatform<'info> {
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
}

// -----------------------------------------------------------------------
// Policy
// -----------------------------------------------------------------------
#[derive(Accounts)]
#[instruction(policy_id: u32, version: u32)]
pub struct CreatePolicy<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(
        init,
        payer = authority,
        space = 8 + Policy::INIT_SPACE,
        seeds = [POLICY_SEED, &policy_id.to_le_bytes(), &version.to_le_bytes()],
        bump,
    )]
    pub policy: Account<'info, Policy>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(policy_id: u32, version: u32)]
pub struct PolicyVersionOps<'info> {
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(mut, seeds = [POLICY_SEED, &policy_id.to_le_bytes(), &version.to_le_bytes()], bump = policy.bump)]
    pub policy: Account<'info, Policy>,
}

#[derive(Accounts)]
#[instruction(template_id: u32, policy_id: u32, version: u32)]
pub struct BindPolicy<'info> {
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(seeds = [POLICY_SEED, &policy_id.to_le_bytes(), &version.to_le_bytes()], bump = policy.bump)]
    pub policy: Account<'info, Policy>,
    #[account(mut, seeds = [TEMPLATE_SEED, &template_id.to_le_bytes()], bump = template.bump)]
    pub template: Box<Account<'info, Template>>,
}

// -----------------------------------------------------------------------
// Template
// -----------------------------------------------------------------------
#[derive(Accounts)]
#[instruction(template_id: u32, name: String, policy_id: u32, policy_version: u32)]
pub struct RegisterTemplate<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(seeds = [POLICY_SEED, &policy_id.to_le_bytes(), &policy_version.to_le_bytes()], bump)]
    pub policy: Account<'info, Policy>,
    #[account(
        init,
        payer = authority,
        space = 8 + Template::INIT_SPACE,
        seeds = [TEMPLATE_SEED, &template_id.to_le_bytes()],
        bump,
    )]
    pub template: Box<Account<'info, Template>>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(template_id: u32)]
pub struct DeprecateTemplate<'info> {
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(mut, seeds = [TEMPLATE_SEED, &template_id.to_le_bytes()], bump = template.bump)]
    pub template: Box<Account<'info, Template>>,
}

// -----------------------------------------------------------------------
// Project
// -----------------------------------------------------------------------
#[derive(Accounts)]
#[instruction(project_id: String, symbol: String, supply: u64, decimals: u8)]
pub struct CreateProject<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(
        init,
        payer = authority,
        space = 8 + Project::INIT_SPACE,
        seeds = [PROJECT_SEED, project_id.as_bytes()],
        bump,
    )]
    pub project: Box<Account<'info, Project>>,
    #[account(
        init,
        payer = authority,
        space = 8 + ProjectMetadata::INIT_SPACE,
        seeds = [METADATA_SEED, project_id.as_bytes()],
        bump,
    )]
    pub metadata: Account<'info, ProjectMetadata>,
    #[account(
        init,
        payer = authority,
        mint::decimals = decimals,
        mint::authority = mint_authority,
        seeds = [MINT_SEED, project_id.as_bytes()],
        bump,
    )]
    pub mint: Box<Account<'info, Mint>>,
    /// CHECK: PDA mint authority; signs mint_to via program seeds.
    #[account(seeds = [MINT_SEED, project_id.as_bytes()], bump)]
    pub mint_authority: UncheckedAccount<'info>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(project_id: String)]
pub struct MutateProject<'info> {
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(mut, seeds = [PROJECT_SEED, project_id.as_bytes()], bump = project.bump)]
    pub project: Box<Account<'info, Project>>,
}

#[derive(Accounts)]
#[instruction(project_id: String, uri: String)]
pub struct UpdateMetadata<'info> {
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(mut, seeds = [PROJECT_SEED, project_id.as_bytes()], bump = project.bump)]
    pub project: Box<Account<'info, Project>>,
    #[account(mut, seeds = [METADATA_SEED, project_id.as_bytes()], bump = metadata.bump)]
    pub metadata: Account<'info, ProjectMetadata>,
}

// -----------------------------------------------------------------------
// Campaign
// -----------------------------------------------------------------------
#[derive(Accounts)]
#[instruction(campaign_id: String, project_id: String, template_id: u32)]
pub struct CreateCampaign<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(seeds = [PROJECT_SEED, project_id.as_bytes()], bump = project.bump)]
    pub project: Box<Account<'info, Project>>,
    #[account(seeds = [TEMPLATE_SEED, &template_id.to_le_bytes()], bump = template.bump)]
    pub template: Box<Account<'info, Template>>,
    #[account(
        init,
        payer = authority,
        space = 8 + Campaign::INIT_SPACE,
        seeds = [CAMPAIGN_SEED, campaign_id.as_bytes()],
        bump,
    )]
    pub campaign: Box<Account<'info, Campaign>>,
    #[account(
        init,
        payer = authority,
        space = 8 + CampaignStats::INIT_SPACE,
        seeds = [STATS_SEED, campaign_id.as_bytes()],
        bump,
    )]
    pub stats: Box<Account<'info, CampaignStats>>,
    #[account(
        init,
        payer = authority,
        token::mint = collateral_mint,
        token::authority = vault_authority,
        seeds = [VAULT_SEED, campaign_id.as_bytes()],
        bump,
    )]
    pub vault: Box<Account<'info, TokenAccount>>,
    /// CHECK: PDA owner of the vault token account.
    #[account(seeds = [VAULT_AUTHORITY_SEED, campaign_id.as_bytes()], bump)]
    pub vault_authority: UncheckedAccount<'info>,
    pub collateral_mint: Box<Account<'info, Mint>>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(campaign_id: String)]
pub struct CreateCampaignVault<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(seeds = [CAMPAIGN_SEED, campaign_id.as_bytes()], bump = campaign.bump)]
    pub campaign: Box<Account<'info, Campaign>>,
    #[account(
        init,
        payer = authority,
        token::mint = collateral_mint,
        token::authority = vault_authority,
        seeds = [VAULT_SEED, campaign_id.as_bytes()],
        bump,
    )]
    pub vault: Box<Account<'info, TokenAccount>>,
    /// CHECK: PDA owner of the vault token account.
    #[account(seeds = [VAULT_AUTHORITY_SEED, campaign_id.as_bytes()], bump)]
    pub vault_authority: UncheckedAccount<'info>,
    pub collateral_mint: Box<Account<'info, Mint>>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(campaign_id: String)]
pub struct ActivateCampaign<'info> {
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(mut, seeds = [CAMPAIGN_SEED, campaign_id.as_bytes()], bump = campaign.bump)]
    pub campaign: Box<Account<'info, Campaign>>,
}

#[derive(Accounts)]
#[instruction(campaign_id: String, amount: u64)]
pub struct DepositCollateral<'info> {
    #[account(mut)]
    pub depositor: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(mut, seeds = [CAMPAIGN_SEED, campaign_id.as_bytes()], bump = campaign.bump)]
    pub campaign: Box<Account<'info, Campaign>>,
    #[account(mut, seeds = [VAULT_SEED, campaign_id.as_bytes()], bump)]
    pub vault: Box<Account<'info, TokenAccount>>,
    #[account(mut)]
    pub depositor_ata: Box<Account<'info, TokenAccount>>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
#[instruction(campaign_id: String, amount: u64)]
pub struct Invest<'info> {
    #[account(mut)]
    pub investor: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(seeds = [PROJECT_SEED, campaign.project_id.as_bytes()], bump = project.bump)]
    pub project: Box<Account<'info, Project>>,
    #[account(mut, seeds = [CAMPAIGN_SEED, campaign_id.as_bytes()], bump = campaign.bump)]
    pub campaign: Box<Account<'info, Campaign>>,
    #[account(mut, seeds = [STATS_SEED, campaign_id.as_bytes()], bump = stats.bump)]
    pub stats: Box<Account<'info, CampaignStats>>,
    #[account(mut, seeds = [VAULT_SEED, campaign_id.as_bytes()], bump)]
    pub vault: Box<Account<'info, TokenAccount>>,
    #[account(mut)]
    pub investor_usdt: Box<Account<'info, TokenAccount>>,
    #[account(mut, seeds = [MINT_SEED, campaign.project_id.as_bytes()], bump)]
    pub project_mint: Box<Account<'info, Mint>>,
    /// CHECK: PDA mint authority; signs mint_to via program seeds.
    #[account(seeds = [MINT_SEED, campaign.project_id.as_bytes()], bump)]
    pub mint_authority: UncheckedAccount<'info>,
    #[account(mut, seeds = [VESTING_SEED, campaign_id.as_bytes(), investor.key().as_ref()], bump)]
    pub vesting_token: Box<Account<'info, TokenAccount>>,
    /// CHECK: PDA owner of the vesting token account.
    #[account(seeds = [VESTING_SEED, campaign_id.as_bytes(), investor.key().as_ref()], bump)]
    pub vesting_authority: UncheckedAccount<'info>,
    #[account(mut, seeds = [VESTING_STATE_SEED, campaign_id.as_bytes(), investor.key().as_ref()], bump)]
    pub vesting: Box<Account<'info, Vesting>>,
    #[account(mut, seeds = [POSITION_SEED, campaign_id.as_bytes(), investor.key().as_ref()], bump)]
    pub position: Box<Account<'info, InvestorPosition>>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(campaign_id: String)]
pub struct SetupInvestor<'info> {
    #[account(mut)]
    pub investor: Signer<'info>,
    #[account(seeds = [CAMPAIGN_SEED, campaign_id.as_bytes()], bump = campaign.bump)]
    pub campaign: Box<Account<'info, Campaign>>,
    #[account(seeds = [MINT_SEED, campaign.project_id.as_bytes()], bump)]
    pub project_mint: Box<Account<'info, Mint>>,
    #[account(
        init,
        payer = investor,
        token::mint = project_mint,
        token::authority = vesting_authority,
        seeds = [VESTING_SEED, campaign_id.as_bytes(), investor.key().as_ref()],
        bump,
    )]
    pub vesting_token: Box<Account<'info, TokenAccount>>,
    /// CHECK: PDA owner of the vesting token account.
    #[account(seeds = [VESTING_SEED, campaign_id.as_bytes(), investor.key().as_ref()], bump)]
    pub vesting_authority: UncheckedAccount<'info>,
    #[account(
        init,
        payer = investor,
        space = 8 + Vesting::INIT_SPACE,
        seeds = [VESTING_STATE_SEED, campaign_id.as_bytes(), investor.key().as_ref()],
        bump,
    )]
    pub vesting: Box<Account<'info, Vesting>>,
    #[account(
        init,
        payer = investor,
        space = 8 + InvestorPosition::INIT_SPACE,
        seeds = [POSITION_SEED, campaign_id.as_bytes(), investor.key().as_ref()],
        bump,
    )]
    pub position: Box<Account<'info, InvestorPosition>>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(campaign_id: String, index: u32)]
pub struct ScheduleOps<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(mut, seeds = [CAMPAIGN_SEED, campaign_id.as_bytes()], bump = campaign.bump)]
    pub campaign: Box<Account<'info, Campaign>>,
    #[account(
        init_if_needed,
        payer = authority,
        space = 8 + CampaignSchedule::INIT_SPACE,
        seeds = [SCHEDULE_SEED, campaign_id.as_bytes(), &index.to_le_bytes()],
        bump,
    )]
    pub schedule: Account<'info, CampaignSchedule>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(campaign_id: String, index: u32)]
pub struct PaySchedule<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(mut, seeds = [CAMPAIGN_SEED, campaign_id.as_bytes()], bump = campaign.bump)]
    pub campaign: Box<Account<'info, Campaign>>,
    #[account(mut, seeds = [STATS_SEED, campaign_id.as_bytes()], bump = stats.bump)]
    pub stats: Box<Account<'info, CampaignStats>>,
    #[account(mut, seeds = [SCHEDULE_SEED, campaign_id.as_bytes(), &index.to_le_bytes()], bump = schedule.bump)]
    pub schedule: Account<'info, CampaignSchedule>,
    #[account(seeds = [VAULT_SEED, campaign_id.as_bytes()], bump)]
    pub vault: Box<Account<'info, TokenAccount>>,
}

#[derive(Accounts)]
#[instruction(campaign_id: String, index: u32)]
pub struct ClaimSchedulePayment<'info> {
    #[account(mut)]
    pub investor: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(seeds = [CAMPAIGN_SEED, campaign_id.as_bytes()], bump = campaign.bump)]
    pub campaign: Box<Account<'info, Campaign>>,
    #[account(mut, seeds = [STATS_SEED, campaign_id.as_bytes()], bump = stats.bump)]
    pub stats: Box<Account<'info, CampaignStats>>,
    #[account(mut, seeds = [SCHEDULE_SEED, campaign_id.as_bytes(), &index.to_le_bytes()], bump = schedule.bump)]
    pub schedule: Account<'info, CampaignSchedule>,
    #[account(mut, seeds = [VAULT_SEED, campaign_id.as_bytes()], bump)]
    pub vault: Box<Account<'info, TokenAccount>>,
    /// CHECK: PDA owner of the vault token account.
    #[account(seeds = [VAULT_AUTHORITY_SEED, campaign_id.as_bytes()], bump)]
    pub vault_authority: UncheckedAccount<'info>,
    #[account(mut, seeds = [POSITION_SEED, campaign_id.as_bytes(), investor.key().as_ref()], bump = position.bump)]
    pub position: Box<Account<'info, InvestorPosition>>,
    #[account(
        init_if_needed,
        payer = investor,
        space = 8 + InvestorScheduleClaim::INIT_SPACE,
        seeds = [SCHEDULE_CLAIM_SEED, campaign_id.as_bytes(), investor.key().as_ref(), &index.to_le_bytes()],
        bump,
    )]
    pub schedule_claim: Account<'info, InvestorScheduleClaim>,
    #[account(mut)]
    pub investor_usdt: Box<Account<'info, TokenAccount>>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(campaign_id: String)]
pub struct CloseSettle<'info> {
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(mut, seeds = [CAMPAIGN_SEED, campaign_id.as_bytes()], bump = campaign.bump)]
    pub campaign: Box<Account<'info, Campaign>>,
    #[account(mut, seeds = [STATS_SEED, campaign_id.as_bytes()], bump = stats.bump)]
    pub stats: Box<Account<'info, CampaignStats>>,
    #[account(seeds = [VAULT_SEED, campaign_id.as_bytes()], bump)]
    pub vault: Box<Account<'info, TokenAccount>>,
}

#[derive(Accounts)]
#[instruction(campaign_id: String)]
pub struct CancelCampaign<'info> {
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(mut, seeds = [CAMPAIGN_SEED, campaign_id.as_bytes()], bump = campaign.bump)]
    pub campaign: Box<Account<'info, Campaign>>,
    #[account(mut, seeds = [STATS_SEED, campaign_id.as_bytes()], bump = stats.bump)]
    pub stats: Box<Account<'info, CampaignStats>>,
    #[account(mut, seeds = [VAULT_SEED, campaign_id.as_bytes()], bump)]
    pub vault: Box<Account<'info, TokenAccount>>,
    /// CHECK: PDA owner of the vault token account.
    #[account(seeds = [VAULT_AUTHORITY_SEED, campaign_id.as_bytes()], bump)]
    pub vault_authority: UncheckedAccount<'info>,
    #[account(mut)]
    pub treasury_ata: Box<Account<'info, TokenAccount>>,
    pub token_program: Program<'info, Token>,
}

// -----------------------------------------------------------------------
// Investor
// -----------------------------------------------------------------------
#[derive(Accounts)]
#[instruction(campaign_id: String)]
pub struct ClaimReturn<'info> {
    #[account(mut)]
    pub investor: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(seeds = [CAMPAIGN_SEED, campaign_id.as_bytes()], bump = campaign.bump)]
    pub campaign: Box<Account<'info, Campaign>>,
    #[account(mut, seeds = [STATS_SEED, campaign_id.as_bytes()], bump = stats.bump)]
    pub stats: Box<Account<'info, CampaignStats>>,
    #[account(mut, seeds = [VAULT_SEED, campaign_id.as_bytes()], bump)]
    pub vault: Box<Account<'info, TokenAccount>>,
    /// CHECK: PDA owner of the vault token account.
    #[account(seeds = [VAULT_AUTHORITY_SEED, campaign_id.as_bytes()], bump)]
    pub vault_authority: UncheckedAccount<'info>,
    #[account(mut, seeds = [POSITION_SEED, campaign_id.as_bytes(), investor.key().as_ref()], bump = position.bump)]
    pub position: Box<Account<'info, InvestorPosition>>,
    #[account(mut)]
    pub investor_usdt: Box<Account<'info, TokenAccount>>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
#[instruction(campaign_id: String)]
pub struct RefundPosition<'info> {
    #[account(mut)]
    pub investor: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(seeds = [CAMPAIGN_SEED, campaign_id.as_bytes()], bump = campaign.bump)]
    pub campaign: Box<Account<'info, Campaign>>,
    #[account(mut, seeds = [VAULT_SEED, campaign_id.as_bytes()], bump)]
    pub vault: Box<Account<'info, TokenAccount>>,
    #[account(seeds = [VAULT_AUTHORITY_SEED, campaign_id.as_bytes()], bump)]
    pub vault_authority: UncheckedAccount<'info>,
    #[account(mut, seeds = [POSITION_SEED, campaign_id.as_bytes(), investor.key().as_ref()], bump = position.bump)]
    pub position: Box<Account<'info, InvestorPosition>>,
    #[account(mut)]
    pub investor_usdt: Box<Account<'info, TokenAccount>>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
#[instruction(campaign_id: String)]
pub struct ReleaseVesting<'info> {
    #[account(mut)]
    pub investor: Signer<'info>,
    #[account(seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(seeds = [CAMPAIGN_SEED, campaign_id.as_bytes()], bump = campaign.bump)]
    pub campaign: Box<Account<'info, Campaign>>,
    #[account(seeds = [MINT_SEED, campaign.project_id.as_bytes()], bump)]
    pub project_mint: Box<Account<'info, Mint>>,
    #[account(mut, seeds = [VESTING_SEED, campaign_id.as_bytes(), investor.key().as_ref()], bump)]
    pub vesting_token: Box<Account<'info, TokenAccount>>,
    #[account(seeds = [VESTING_SEED, campaign_id.as_bytes(), investor.key().as_ref()], bump)]
    pub vesting_authority: UncheckedAccount<'info>,
    #[account(
        mut,
        seeds = [VESTING_STATE_SEED, campaign_id.as_bytes(), investor.key().as_ref()],
        bump = vesting.bump,
    )]
    pub vesting: Box<Account<'info, Vesting>>,
    #[account(mut)]
    pub investor_ata: Box<Account<'info, TokenAccount>>,
    #[account(mut, seeds = [POSITION_SEED, campaign_id.as_bytes(), investor.key().as_ref()], bump = position.bump)]
    pub position: Box<Account<'info, InvestorPosition>>,
    pub token_program: Program<'info, Token>,
}

// -----------------------------------------------------------------------
// Treasury
// -----------------------------------------------------------------------
#[derive(Accounts)]
#[instruction(campaign_id: String)]
pub struct CollectUnclaimed<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(mut, seeds = [PLATFORM_SEED], bump = platform.bump)]
    pub platform: Box<Account<'info, PlatformRegistry>>,
    #[account(mut, seeds = [CAMPAIGN_SEED, campaign_id.as_bytes()], bump = campaign.bump)]
    pub campaign: Box<Account<'info, Campaign>>,
    #[account(mut, seeds = [STATS_SEED, campaign_id.as_bytes()], bump = stats.bump)]
    pub stats: Box<Account<'info, CampaignStats>>,
    #[account(mut, seeds = [VAULT_SEED, campaign_id.as_bytes()], bump)]
    pub vault: Box<Account<'info, TokenAccount>>,
    #[account(seeds = [VAULT_AUTHORITY_SEED, campaign_id.as_bytes()], bump)]
    pub vault_authority: UncheckedAccount<'info>,
    #[account(mut)]
    pub treasury_ata: Box<Account<'info, TokenAccount>>,
    pub token_program: Program<'info, Token>,
}

#[program]
pub mod cattle_platform {
    use super::*;

    // ---------------------------------------------------------------------
    // Platform
    // ---------------------------------------------------------------------
    pub fn initialize_platform_registry(
        ctx: Context<InitializePlatform>,
        _platform_id: String,
        governance_authority: Pubkey,
        operations_authority: Pubkey,
        treasury_authority: Pubkey,
        default_collateral_mint: Pubkey,
        default_soft_cap_bps: u16,
        default_hard_cap_bps: u16,
        default_investment_mode: u8,
    ) -> Result<()> {
        assert_governance_seeds(&ctx, &governance_authority)?;
        let platform = &mut ctx.accounts.platform;
        platform.governance_authority = governance_authority;
        platform.operations_authority = operations_authority;
        platform.treasury_authority = treasury_authority;
        platform.default_collateral_mint = default_collateral_mint;
        platform.default_soft_cap_bps = default_soft_cap_bps;
        platform.default_hard_cap_bps = default_hard_cap_bps;
        platform.default_investment_mode = default_investment_mode;
        platform.platform_state = PlatformState::Active;
        platform.policy_version = 0;
        platform.bump = ctx.bumps.platform;
        ctx.accounts.policy_registry.bump = ctx.bumps.policy_registry;
        ctx.accounts.template_registry.bump = ctx.bumps.template_registry;
        emit!(PlatformStateChanged { platform_state: 0 });
        Ok(())
    }

    pub fn update_platform_authorities(
        ctx: Context<MutatePlatform>,
        governance_authority: Pubkey,
        operations_authority: Pubkey,
        treasury_authority: Pubkey,
    ) -> Result<()> {
        assert_governance(&ctx.accounts.platform, &ctx.accounts.authority.key())?;
        let p = &mut ctx.accounts.platform;
        p.governance_authority = governance_authority;
        p.operations_authority = operations_authority;
        p.treasury_authority = treasury_authority;
        Ok(())
    }

    pub fn update_platform_defaults(
        ctx: Context<MutatePlatform>,
        default_soft_cap_bps: u16,
        default_hard_cap_bps: u16,
        default_investment_mode: u8,
    ) -> Result<()> {
        assert_governance(&ctx.accounts.platform, &ctx.accounts.authority.key())?;
        let p = &mut ctx.accounts.platform;
        p.default_soft_cap_bps = default_soft_cap_bps;
        p.default_hard_cap_bps = default_hard_cap_bps;
        p.default_investment_mode = default_investment_mode;
        Ok(())
    }

    pub fn set_platform_state(ctx: Context<MutatePlatform>, state: u8) -> Result<()> {
        assert_governance(&ctx.accounts.platform, &ctx.accounts.authority.key())?;
        ctx.accounts.platform.platform_state = match state {
            0 => PlatformState::Active,
            1 => PlatformState::Paused,
            2 => PlatformState::Maintenance,
            _ => return err!(CattleError::InvalidCampaignState),
        };
        emit!(PlatformStateChanged { platform_state: state });
        Ok(())
    }

    // ---------------------------------------------------------------------
    // Policy
    // ---------------------------------------------------------------------
    pub fn create_policy(
        ctx: Context<CreatePolicy>,
        policy_id: u32,
        version: u32,
        kind: u8,
    ) -> Result<()> {
        assert_governance(&ctx.accounts.platform, &ctx.accounts.authority.key())?;
        let p = &mut ctx.accounts.policy;
        p.policy_id = policy_id;
        p.version = version;
        p.kind = kind;
        p.active = true;
        p.bump = ctx.bumps.policy;
        Ok(())
    }

    pub fn create_policy_version(
        ctx: Context<CreatePolicy>,
        policy_id: u32,
        version: u32,
        kind: u8,
    ) -> Result<()> {
        // Same as create_policy; new version = new account (seeds include version).
        create_policy(ctx, policy_id, version, kind)
    }

    pub fn activate_policy_version(
        ctx: Context<PolicyVersionOps>,
        policy_id: u32,
        version: u32,
    ) -> Result<()> {
        assert_governance(&ctx.accounts.platform, &ctx.accounts.authority.key())?;
        ctx.accounts.policy.active = true;
        Ok(())
    }

    pub fn deprecate_policy_version(
        ctx: Context<PolicyVersionOps>,
        policy_id: u32,
        version: u32,
    ) -> Result<()> {
        assert_governance(&ctx.accounts.platform, &ctx.accounts.authority.key())?;
        ctx.accounts.policy.active = false;
        Ok(())
    }

    pub fn bind_policy_to_template(
        ctx: Context<BindPolicy>,
        template_id: u32,
        policy_id: u32,
        version: u32,
    ) -> Result<()> {
        assert_governance(&ctx.accounts.platform, &ctx.accounts.authority.key())?;
        require!(ctx.accounts.policy.active, CattleError::Unauthorized);
        let t = &mut ctx.accounts.template;
        t.policy_id = policy_id;
        t.policy_version = version;
        Ok(())
    }

    // ---------------------------------------------------------------------
    // Template
    // ---------------------------------------------------------------------
    pub fn register_template(
        ctx: Context<RegisterTemplate>,
        template_id: u32,
        name: String,
        policy_id: u32,
        policy_version: u32,
    ) -> Result<()> {
        assert_governance(&ctx.accounts.platform, &ctx.accounts.authority.key())?;
        require!(ctx.accounts.policy.active, CattleError::Unauthorized);
        let t = &mut ctx.accounts.template;
        t.template_id = template_id;
        t.name = name;
        t.policy_id = policy_id;
        t.policy_version = policy_version;
        t.active = true;
        t.bump = ctx.bumps.template;
        Ok(())
    }

    pub fn deprecate_template(
        ctx: Context<DeprecateTemplate>,
        template_id: u32,
    ) -> Result<()> {
        assert_governance(&ctx.accounts.platform, &ctx.accounts.authority.key())?;
        ctx.accounts.template.active = false;
        Ok(())
    }

    // ---------------------------------------------------------------------
    // Project
    // ---------------------------------------------------------------------
    pub fn create_project(
        ctx: Context<CreateProject>,
        project_id: String,
        name: String,
        symbol: String,
        supply: u64,
        decimals: u8,
        authority: Pubkey,
        platform_id: String,
        uri: String,
        _token_price: u64,
    ) -> Result<()> {
        assert_active(&ctx.accounts.platform)?;
        require_keys_eq!(
            ctx.accounts.platform.operations_authority,
            ctx.accounts.authority.key(),
            CattleError::Unauthorized
        );
        let p = &mut ctx.accounts.project;
        p.project_id = project_id;
        p.name = name;
        p.symbol = symbol;
        p.supply = supply;
        p.decimals = decimals;
        p.authority = authority;
        p.status = 0;
        p.platform_id = platform_id;
        p.bump = ctx.bumps.project;
        ctx.accounts.metadata.project_id = p.project_id.clone();
        ctx.accounts.metadata.uri = uri;
        ctx.accounts.metadata.bump = ctx.bumps.metadata;
        Ok(())
    }

    pub fn update_project_metadata(
        ctx: Context<UpdateMetadata>,
        project_id: String,
        uri: String,
    ) -> Result<()> {
        require_keys_eq!(
            ctx.accounts.platform.operations_authority,
            ctx.accounts.authority.key(),
            CattleError::Unauthorized
        );
        ctx.accounts.metadata.uri = uri;
        Ok(())
    }

    pub fn configure_project_token(
        ctx: Context<MutateProject>,
        project_id: String,
    ) -> Result<()> {
        require_keys_eq!(
            ctx.accounts.platform.operations_authority,
            ctx.accounts.authority.key(),
            CattleError::Unauthorized
        );
        Ok(())
    }

    pub fn pause_project(ctx: Context<MutateProject>, project_id: String) -> Result<()> {
        require_keys_eq!(
            ctx.accounts.platform.operations_authority,
            ctx.accounts.authority.key(),
            CattleError::Unauthorized
        );
        ctx.accounts.project.status = 1;
        Ok(())
    }

    pub fn resume_project(ctx: Context<MutateProject>, project_id: String) -> Result<()> {
        require_keys_eq!(
            ctx.accounts.platform.operations_authority,
            ctx.accounts.authority.key(),
            CattleError::Unauthorized
        );
        ctx.accounts.project.status = 0;
        Ok(())
    }

    pub fn close_project(ctx: Context<MutateProject>, project_id: String) -> Result<()> {
        require_keys_eq!(
            ctx.accounts.platform.operations_authority,
            ctx.accounts.authority.key(),
            CattleError::Unauthorized
        );
        ctx.accounts.project.status = 2;
        Ok(())
    }

    // ---------------------------------------------------------------------
    // Campaign
    // ---------------------------------------------------------------------
    #[allow(clippy::too_many_arguments)]
    pub fn create_campaign(
        ctx: Context<CreateCampaign>,
        campaign_id: String,
        project_id: String,
        template_id: u32,
        name: String,
        funding_goal: u64,
        min_funding_goal: u64,
        start_date: i64,
        end_date: i64,
        authority: Pubkey,
        platform_id: String,
        collateral_amount: u64,
        token_price: u64,
    ) -> Result<()> {
        msg!("create_campaign handler");
        assert_active(&ctx.accounts.platform)?;
        require_keys_eq!(
            ctx.accounts.platform.operations_authority,
            ctx.accounts.authority.key(),
            CattleError::Unauthorized
        );
        require!(token_price > 0, CattleError::InvalidPercentage);
        require!(end_date > start_date, CattleError::InvalidCampaignState);
        require!(min_funding_goal <= funding_goal, CattleError::InvalidCampaignState);
        let c = &mut ctx.accounts.campaign;
        c.campaign_id = campaign_id;
        c.project_id = project_id;
        c.template_id = template_id;
        c.name = name;
        c.funding_goal = funding_goal;
        c.min_funding_goal = min_funding_goal;
        c.start_date = start_date;
        c.end_date = end_date;
        c.state = CampaignState::Draft;
        c.authority = authority;
        c.platform_id = platform_id;
        c.collateral_amount = collateral_amount;
        c.collateral_deposited = 0;
        c.is_collateral_locked = false;
        c.total_raised = 0;
        c.token_price = token_price;
        c.bump = ctx.bumps.campaign;
        let s = &mut ctx.accounts.stats;
        s.campaign_id = c.campaign_id.clone();
        s.capital_remaining = funding_goal;
        s.distributable = 0;
        s.investors_count = 0;
        s.bump = ctx.bumps.stats;
        Ok(())
    }

    pub fn create_campaign_vault(ctx: Context<CreateCampaignVault>, _campaign_id: String) -> Result<()> {
        assert_active(&ctx.accounts.platform)?;
        require_keys_eq!(
            ctx.accounts.platform.operations_authority,
            ctx.accounts.authority.key(),
            CattleError::Unauthorized
        );
        require!(
            matches!(ctx.accounts.campaign.state, CampaignState::Draft),
            CattleError::InvalidCampaignState
        );
        msg!("create_campaign_vault should be called after initialize of campaign and stats");
        Ok(())
    }

    pub fn activate_campaign(ctx: Context<ActivateCampaign>, campaign_id: String) -> Result<()> {
        require_keys_eq!(
            ctx.accounts.platform.operations_authority,
            ctx.accounts.authority.key(),
            CattleError::Unauthorized
        );
        let c = &mut ctx.accounts.campaign;
        // Allow zero-collateral campaigns to activate directly from Draft
        if c.collateral_amount == 0 {
            require!(
                matches!(c.state, CampaignState::Draft),
                CattleError::InvalidCampaignState
            );
        } else {
            require!(
                matches!(c.state, CampaignState::CollateralPending),
                CattleError::InvalidCampaignState
            );
        }
        let clock = Clock::get()?;
        require!(clock.unix_timestamp >= c.start_date, CattleError::StartNotReached);
        let from = cs(&c.state);
        c.state = CampaignState::Active;
        emit!(CampaignStateChanged {
            campaign_id: campaign_id.clone(),
            from,
            to: cs(&c.state),
        });
        Ok(())
    }

    pub fn deposit_collateral(
        ctx: Context<DepositCollateral>,
        campaign_id: String,
        amount: u64,
    ) -> Result<()> {
        assert_active(&ctx.accounts.platform)?;
        let c = &mut ctx.accounts.campaign;
        require!(
            matches!(c.state, CampaignState::Draft),
            CattleError::InvalidCampaignState
        );
        require!(!c.is_collateral_locked, CattleError::CollateralLocked);
        require!(amount > 0, CattleError::InvalidPercentage);
        token::transfer(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.depositor_ata.to_account_info(),
                    to: ctx.accounts.vault.to_account_info(),
                    authority: ctx.accounts.depositor.to_account_info(),
                },
            ),
            amount,
        )?;
        c.collateral_deposited = c
            .collateral_deposited
            .checked_add(amount)
            .ok_or(CattleError::MathOverflow)?;
        if c.collateral_deposited >= c.collateral_amount {
            c.is_collateral_locked = true;
            let from = cs(&c.state);
            c.state = CampaignState::CollateralPending;
            emit!(CampaignStateChanged {
                campaign_id: campaign_id.clone(),
                from,
                to: cs(&c.state),
            });
        }
        emit!(CollateralDeposited {
            campaign_id: campaign_id.clone(),
            amount,
        });
        Ok(())
    }

    pub fn invest(ctx: Context<Invest>, campaign_id: String, amount: u64) -> Result<()> {
        assert_active(&ctx.accounts.platform)?;
        let c = &mut ctx.accounts.campaign;
        require!(
            matches!(c.state, CampaignState::Active),
            CattleError::InvalidCampaignState
        );
        let clock = Clock::get()?;
        require!(clock.unix_timestamp <= c.end_date, CattleError::WindowClosed);
        require!(amount > 0, CattleError::InvalidPercentage);
        // USDT transfer investor -> vault
        token::transfer(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.investor_usdt.to_account_info(),
                    to: ctx.accounts.vault.to_account_info(),
                    authority: ctx.accounts.investor.to_account_info(),
                },
            ),
            amount,
        )?;
        // Mint project tokens into vesting PDA
        let decimals = ctx.accounts.project.decimals;
        let tokens = (amount as u128)
            .checked_mul(10u128.pow(decimals as u32))
            .ok_or(CattleError::MathOverflow)?
            / (c.token_price as u128);
        let mint_bump = ctx.bumps.mint_authority;
        let mint_seeds = &[MINT_SEED, c.project_id.as_bytes(), &[mint_bump]];
        token::mint_to(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                MintTo {
                    mint: ctx.accounts.project_mint.to_account_info(),
                    to: ctx.accounts.vesting_token.to_account_info(),
                    authority: ctx.accounts.mint_authority.to_account_info(),
                },
                &[mint_seeds],
            ),
            tokens as u64,
        )?;
        // Initialize or update vesting state
        let vesting = &mut ctx.accounts.vesting;
        vesting.campaign_id = campaign_id.clone();
        vesting.investor = ctx.accounts.investor.key();
        vesting.mint = ctx.accounts.project_mint.key();
        vesting.amount = tokens as u64;
        // Release after campaign end date + 30 day cliff
        vesting.release_date = c.end_date + 30 * 24 * 60 * 60;
        vesting.released = false;
        vesting.bump = ctx.bumps.vesting;
        let is_new = ctx.accounts.position.amount == 0;
        let pos = &mut ctx.accounts.position;
        pos.campaign_id = campaign_id.clone();
        pos.investor = ctx.accounts.investor.key();
        pos.amount = pos.amount.checked_add(amount).ok_or(CattleError::MathOverflow)?;
        pos.token_mint = ctx.accounts.project_mint.key();
        pos.status = 1; // confirmed
        pos.bump = ctx.bumps.position;
        // State transitions based on funding
        let from = cs(&c.state);
        if c.total_raised + amount >= c.funding_goal {
            c.state = CampaignState::Success;
        } else if c.total_raised + amount >= c.min_funding_goal {
            c.state = CampaignState::PartialSuccess;
        }
        c.total_raised = c.total_raised.checked_add(amount).ok_or(CattleError::MathOverflow)?;
        if is_new {
            ctx.accounts.stats.investors_count += 1;
        }
        emit!(InvestmentConfirmed {
            campaign_id: campaign_id.clone(),
            investor: ctx.accounts.investor.key(),
            amount,
            token_mint: ctx.accounts.project_mint.key(),
        });
        if from != cs(&c.state) {
            emit!(CampaignStateChanged {
                campaign_id: campaign_id.clone(),
                from,
                to: cs(&c.state),
            });
        }
        Ok(())
    }

    pub fn setup_investor(_ctx: Context<SetupInvestor>, _campaign_id: String) -> Result<()> {
        Ok(())
    }

    pub fn add_schedule(
        ctx: Context<ScheduleOps>,
        campaign_id: String,
        index: u32,
        payment_timestamp: i64,
        capital_percentage: u16,
        interest_percentage: u16,
    ) -> Result<()> {
        require_keys_eq!(
            ctx.accounts.platform.operations_authority,
            ctx.accounts.authority.key(),
            CattleError::Unauthorized
        );
        let c = &ctx.accounts.campaign;
        require!(capital_percentage > 0, CattleError::InvalidPercentage);
        require!(interest_percentage > 0, CattleError::InvalidPercentage);
        require!(
            payment_timestamp > c.end_date,
            CattleError::DeadlineNotReached
        );
        let s = &mut ctx.accounts.schedule;
        s.campaign_id = campaign_id;
        s.index = index;
        s.payment_timestamp = payment_timestamp;
        s.capital_percentage = capital_percentage;
        s.interest_percentage = interest_percentage;
        s.is_paid = false;
        s.schedule_updates_count = 0;
        s.bump = ctx.bumps.schedule;
        Ok(())
    }

    pub fn update_schedule(
        ctx: Context<ScheduleOps>,
        campaign_id: String,
        index: u32,
        new_timestamp: i64,
    ) -> Result<()> {
        require_keys_eq!(
            ctx.accounts.platform.operations_authority,
            ctx.accounts.authority.key(),
            CattleError::Unauthorized
        );
        let c = &ctx.accounts.campaign;
        let s = &mut ctx.accounts.schedule;
        require!(s.schedule_updates_count < 3, CattleError::TooManyScheduleUpdates);
        require!(!s.is_paid, CattleError::InvalidCampaignState);
        require!(new_timestamp > c.end_date, CattleError::DeadlineNotReached);
        let clock = Clock::get()?;
        require!(clock.unix_timestamp < s.payment_timestamp, CattleError::DeadlineNotReached);
        s.payment_timestamp = new_timestamp;
        s.schedule_updates_count += 1;
        Ok(())
    }

    pub fn pay_schedule(
        ctx: Context<PaySchedule>,
        campaign_id: String,
        index: u32,
    ) -> Result<()> {
        require_keys_eq!(
            ctx.accounts.platform.operations_authority,
            ctx.accounts.authority.key(),
            CattleError::Unauthorized
        );
        let c = &ctx.accounts.campaign;
        let s = &mut ctx.accounts.schedule;
        require!(
            matches!(c.state, CampaignState::SettlementPending | CampaignState::Settled),
            CattleError::InvalidCampaignState
        );
        require!(!s.is_paid, CattleError::InvalidCampaignState);
        let clock = Clock::get()?;
        require!(clock.unix_timestamp >= s.payment_timestamp, CattleError::DeadlineNotReached);
        s.is_paid = true;
        emit!(SchedulePaid {
            campaign_id: campaign_id.clone(),
            index,
            paid: 0,
        });
        Ok(())
    }

    pub fn claim_schedule_payment(
        ctx: Context<ClaimSchedulePayment>,
        campaign_id: String,
        index: u32,
    ) -> Result<()> {
        let c = &ctx.accounts.campaign;
        let s = &mut ctx.accounts.schedule;
        let pos = &mut ctx.accounts.position;
        let claim = &mut ctx.accounts.schedule_claim;
        require!(s.is_paid, CattleError::InvalidCampaignState);
        require!(!claim.claimed, CattleError::InvalidCampaignState);
        let clock = Clock::get()?;
        require!(clock.unix_timestamp >= s.payment_timestamp, CattleError::DeadlineNotReached);
        let total_raised = c.total_raised;
        require!(total_raised > 0, CattleError::NothingToClaim);
        let total_pct = (s.capital_percentage as u128)
            .checked_add(s.interest_percentage as u128)
            .ok_or(CattleError::MathOverflow)?;
        let payout = (pos.amount as u128)
            .checked_mul(total_pct)
            .ok_or(CattleError::MathOverflow)?
            / 10000;
        require!(payout > 0, CattleError::NothingToClaim);
        let vault_balance = ctx.accounts.vault.amount;
        require!((payout as u64) <= vault_balance, CattleError::NothingToClaim);
        let vault_bump = ctx.bumps.vault_authority;
        let vault_seeds = &[VAULT_AUTHORITY_SEED, campaign_id.as_bytes(), &[vault_bump]];
        token::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.vault.to_account_info(),
                    to: ctx.accounts.investor_usdt.to_account_info(),
                    authority: ctx.accounts.vault_authority.to_account_info(),
                },
                &[vault_seeds],
            ),
            payout as u64,
        )?;
        claim.claimed = true;
        emit!(SchedulePaid {
            campaign_id: campaign_id.clone(),
            index,
            paid: payout as u64,
        });
        Ok(())
    }

    pub fn close_campaign(ctx: Context<CloseSettle>, campaign_id: String) -> Result<()> {
        require_keys_eq!(
            ctx.accounts.platform.operations_authority,
            ctx.accounts.authority.key(),
            CattleError::Unauthorized
        );
        let c = &mut ctx.accounts.campaign;
        let clock = Clock::get()?;
        require!(clock.unix_timestamp > c.end_date, CattleError::DeadlineNotReached);
        let from = cs(&c.state);
        if c.total_raised < c.min_funding_goal {
            c.state = CampaignState::Failed;
        } else {
            c.state = CampaignState::SettlementPending;
        }
        emit!(CampaignStateChanged {
            campaign_id: campaign_id.clone(),
            from,
            to: cs(&c.state),
        });
        Ok(())
    }

    pub fn settle_campaign(ctx: Context<CloseSettle>, campaign_id: String) -> Result<()> {
        require_keys_eq!(
            ctx.accounts.platform.operations_authority,
            ctx.accounts.authority.key(),
            CattleError::Unauthorized
        );
        let c = &mut ctx.accounts.campaign;
        require!(
            matches!(c.state, CampaignState::SettlementPending),
            CattleError::InvalidCampaignState
        );
        // Distributable = current vault balance (collateral + investments).
        // Refinement: apply 50% collateral top-up rule (TemporalCampaign.calculateEarnings).
        let vault_balance = ctx.accounts.vault.amount;
        let s = &mut ctx.accounts.stats;
        s.distributable = vault_balance;
        s.capital_remaining = c.funding_goal.saturating_sub(c.total_raised);
        let from = cs(&c.state);
        c.state = CampaignState::Settled;
        emit!(CampaignStateChanged {
            campaign_id: campaign_id.clone(),
            from,
            to: cs(&c.state),
        });
        Ok(())
    }

    pub fn cancel_campaign(ctx: Context<CancelCampaign>, campaign_id: String) -> Result<()> {
        require_keys_eq!(
            ctx.accounts.platform.operations_authority,
            ctx.accounts.authority.key(),
            CattleError::Unauthorized
        );
        let c = &mut ctx.accounts.campaign;
        require!(
            !matches!(c.state, CampaignState::Settled | CampaignState::Cancelled | CampaignState::Failed),
            CattleError::InvalidCampaignState
        );
        let from = cs(&c.state);
        c.state = CampaignState::Cancelled;
        // Return vault (investments + collateral) to treasury.
        let vault_bump = ctx.bumps.vault_authority;
        let vault_seeds = &[VAULT_AUTHORITY_SEED, campaign_id.as_bytes(), &[vault_bump]];
        let amount = ctx.accounts.vault.amount;
        if amount > 0 {
            token::transfer(
                CpiContext::new_with_signer(
                    ctx.accounts.token_program.to_account_info(),
                    Transfer {
                        from: ctx.accounts.vault.to_account_info(),
                        to: ctx.accounts.treasury_ata.to_account_info(),
                        authority: ctx.accounts.vault_authority.to_account_info(),
                    },
                    &[vault_seeds],
                ),
                amount,
            )?;
            emit!(CollateralReleased {
                campaign_id: campaign_id.clone(),
                amount,
            });
        }
        emit!(CampaignStateChanged {
            campaign_id: campaign_id.clone(),
            from,
            to: cs(&c.state),
        });
        Ok(())
    }

    // ---------------------------------------------------------------------
    // Investor
    // ---------------------------------------------------------------------
    pub fn claim_return(ctx: Context<ClaimReturn>, campaign_id: String) -> Result<()> {
        let c = &ctx.accounts.campaign;
        require!(
            matches!(c.state, CampaignState::Settled),
            CattleError::InvalidCampaignState
        );
        let pos = &mut ctx.accounts.position;
        require!(pos.status == 1, CattleError::NotConfirmed);
        let total_raised = c.total_raised;
        require!(total_raised > 0, CattleError::NothingToClaim);
        let payout = (pos.amount as u128)
            .checked_mul(ctx.accounts.stats.distributable as u128)
            .ok_or(CattleError::MathOverflow)?
            / (total_raised as u128);
        require!(payout > 0, CattleError::NothingToClaim);
        let vault_bump = ctx.bumps.vault_authority;
        let vault_seeds = &[VAULT_AUTHORITY_SEED, campaign_id.as_bytes(), &[vault_bump]];
        token::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.vault.to_account_info(),
                    to: ctx.accounts.investor_usdt.to_account_info(),
                    authority: ctx.accounts.vault_authority.to_account_info(),
                },
                &[vault_seeds],
            ),
            payout as u64,
        )?;
        pos.debt = payout as u64;
        pos.status = 2; // claimed
        emit!(ReturnClaimed {
            campaign_id: campaign_id.clone(),
            investor: ctx.accounts.investor.key(),
            amount: payout as u64,
        });
        Ok(())
    }

    pub fn refund_position(ctx: Context<RefundPosition>, campaign_id: String) -> Result<()> {
        let c = &ctx.accounts.campaign;
        require!(
            matches!(c.state, CampaignState::Failed | CampaignState::Cancelled),
            CattleError::InvalidCampaignState
        );
        let pos = &mut ctx.accounts.position;
        require!(pos.status == 1, CattleError::NotConfirmed);
        let amount = pos.amount;
        let vault_bump = ctx.bumps.vault_authority;
        let vault_seeds = &[VAULT_AUTHORITY_SEED, campaign_id.as_bytes(), &[vault_bump]];
        token::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.vault.to_account_info(),
                    to: ctx.accounts.investor_usdt.to_account_info(),
                    authority: ctx.accounts.vault_authority.to_account_info(),
                },
                &[vault_seeds],
            ),
            amount,
        )?;
        pos.status = 3; // refunded
        Ok(())
    }

    pub fn release_vesting(ctx: Context<ReleaseVesting>, campaign_id: String) -> Result<()> {
        let vesting = &ctx.accounts.vesting;
        let clock = Clock::get()?;
        require!(clock.unix_timestamp >= vesting.release_date, CattleError::VestingLocked);
        require!(!vesting.released, CattleError::InvalidCampaignState);
        let amount = ctx.accounts.vesting_token.amount;
        let bump = ctx.bumps.vesting_authority;
        let investor_key = ctx.accounts.investor.key();
        let seeds = &[
            VESTING_SEED,
            campaign_id.as_bytes(),
            investor_key.as_ref(),
            &[bump],
        ];
        token::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.vesting_token.to_account_info(),
                    to: ctx.accounts.investor_ata.to_account_info(),
                    authority: ctx.accounts.vesting_authority.to_account_info(),
                },
                &[seeds],
            ),
            amount,
        )?;
        ctx.accounts.vesting.released = true;
        emit!(VestingReleased {
            campaign_id: campaign_id.clone(),
            investor: ctx.accounts.investor.key(),
            amount,
        });
        Ok(())
    }

    // ---------------------------------------------------------------------
    // Treasury
    // ---------------------------------------------------------------------
    pub fn collect_unclaimed(ctx: Context<CollectUnclaimed>, campaign_id: String) -> Result<()> {
        require_keys_eq!(
            ctx.accounts.platform.treasury_authority,
            ctx.accounts.authority.key(),
            CattleError::Unauthorized
        );
        let c = &ctx.accounts.campaign;
        let clock = Clock::get()?;
        require!(
            clock.unix_timestamp >= c.end_date + 365 * 24 * 60 * 60,
            CattleError::DeadlineNotReached
        );
        let amount = ctx.accounts.vault.amount;
        if amount > 0 {
            let bump = ctx.bumps.vault_authority;
            let seeds = &[VAULT_AUTHORITY_SEED, campaign_id.as_bytes(), &[bump]];
            token::transfer(
                CpiContext::new_with_signer(
                    ctx.accounts.token_program.to_account_info(),
                    Transfer {
                        from: ctx.accounts.vault.to_account_info(),
                        to: ctx.accounts.treasury_ata.to_account_info(),
                        authority: ctx.accounts.vault_authority.to_account_info(),
                    },
                    &[seeds],
                ),
                amount,
            )?;
        }
        Ok(())
    }
}

fn assert_governance_seeds(ctx: &Context<InitializePlatform>, gov: &Pubkey) -> Result<()> {
    require_keys_eq!(ctx.accounts.authority.key(), *gov, CattleError::Unauthorized);
    Ok(())
}
