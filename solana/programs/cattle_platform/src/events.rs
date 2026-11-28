use anchor_lang::prelude::*;

#[event]
pub struct PlatformStateChanged {
    pub platform_state: u8,
}

#[event]
pub struct CampaignStateChanged {
    pub campaign_id: String,
    pub from: u8,
    pub to: u8,
}

#[event]
pub struct InvestmentConfirmed {
    pub campaign_id: String,
    pub investor: Pubkey,
    pub amount: u64,
    pub token_mint: Pubkey,
}

#[event]
pub struct CollateralDeposited {
    pub campaign_id: String,
    pub amount: u64,
}

#[event]
pub struct CollateralReleased {
    pub campaign_id: String,
    pub amount: u64,
}

#[event]
pub struct SchedulePaid {
    pub campaign_id: String,
    pub index: u32,
    pub paid: u64,
}

#[event]
pub struct ReturnClaimed {
    pub campaign_id: String,
    pub investor: Pubkey,
    pub amount: u64,
}

#[event]
pub struct VestingReleased {
    pub campaign_id: String,
    pub investor: Pubkey,
    pub amount: u64,
}

#[event]
pub struct TxRecorded {
    pub reference_type: String,
    pub reference_id: String,
    pub status: u8,
}
