use anchor_lang::prelude::*;

#[error_code]
pub enum CattleError {
    #[msg("Platform registry already initialized")]
    AlreadyInitialized,
    #[msg("Unauthorized: caller is not the required authority")]
    Unauthorized,
    #[msg("Platform is paused or in maintenance")]
    PlatformNotActive,
    #[msg("Invalid state transition")]
    InvalidTransition,
    #[msg("Campaign is not in the expected state")]
    InvalidCampaignState,
    #[msg("Collateral already locked")]
    CollateralLocked,
    #[msg("Deadline not reached")]
    DeadlineNotReached,
    #[msg("Start date not reached")]
    StartNotReached,
    #[msg("Investment window closed")]
    WindowClosed,
    #[msg("Funding goal exceeded")]
    OverFunded,
    #[msg("Soft cap not reached: campaign failed")]
    BelowSoftCap,
    #[msg("Schedule updates exceeded (max 3)")]
    TooManyScheduleUpdates,
    #[msg("Nothing to claim")]
    NothingToClaim,
    #[msg("Vesting still locked")]
    VestingLocked,
    #[msg("Investment not confirmed")]
    NotConfirmed,
    #[msg("Math overflow")]
    MathOverflow,
    #[msg("Invalid percentage (must be > 0)")]
    InvalidPercentage,
}
