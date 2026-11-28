const crypto = require('crypto');
const fs = require('fs');
const path = 'F:\\Projects\\CattleToken\\backend\\src\\solana\\cattle_platform.idl.json';
const idl = JSON.parse(fs.readFileSync(path, 'utf8'));

// Mapping: camelCase (current IDL) → snake_case (Rust program)
const nameMap = {
  'initializePlatformRegistry': 'initialize_platform_registry',
  'updatePlatformAuthorities': 'update_platform_authorities',
  'updatePlatformDefaults': 'update_platform_defaults',
  'setPlatformState': 'set_platform_state',
  'createPolicy': 'create_policy',
  'createPolicyVersion': 'create_policy_version',
  'activatePolicyVersion': 'activate_policy_version',
  'deprecatePolicyVersion': 'deprecate_policy_version',
  'bindPolicyToTemplate': 'bind_policy_to_template',
  'registerTemplate': 'register_template',
  'deprecateTemplate': 'deprecate_template',
  'createProject': 'create_project',
  'updateProjectMetadata': 'update_project_metadata',
  'configureProjectToken': 'configure_project_token',
  'pauseProject': 'pause_project',
  'resumeProject': 'resume_project',
  'closeProject': 'close_project',
  'createCampaign': 'create_campaign',
  'activateCampaign': 'activate_campaign',
  'depositCollateral': 'deposit_collateral',
  'invest': 'invest',
  'addSchedule': 'add_schedule',
  'updateSchedule': 'update_schedule',
  'closeCampaign': 'close_campaign',
  'settleCampaign': 'settle_campaign',
  'cancelCampaign': 'cancel_campaign',
  'claimReturn': 'claim_return',
  'refundPosition': 'refund_position',
  'releaseVesting': 'release_vesting',
  'collectUnclaimed': 'collect_unclaimed'
};

// Rename instructions and recalculate discriminators
idl.instructions.forEach(ix => {
  const rustName = nameMap[ix.name];
  if (rustName) {
    console.log(`${ix.name} → ${rustName}`);
    ix.name = rustName;
    // Recalculate discriminator with snake_case name
    const hash = crypto.createHash('sha256').update('global:' + rustName).digest();
    ix.discriminator = Array.from(hash.slice(0, 8));
  } else {
    console.log(`⚠️  No mapping for: ${ix.name}`);
  }
});

fs.writeFileSync(path, JSON.stringify(idl, null, 2) + '\n');
console.log('\n✅ Instruction names updated to snake_case with correct discriminators');
