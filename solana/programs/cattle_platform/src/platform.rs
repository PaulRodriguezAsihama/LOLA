use anchor_lang::prelude::*;
use crate::state::*;
use crate::errors::*;

pub fn assert_governance(platform: &PlatformRegistry, signer: &Pubkey) -> Result<()> {
    require_keys_eq!(platform.governance_authority, *signer, CattleError::Unauthorized);
    Ok(())
}

pub fn assert_active(platform: &PlatformRegistry) -> Result<()> {
    require!(
        matches!(platform.platform_state, PlatformState::Active),
        CattleError::PlatformNotActive
    );
    Ok(())
}
