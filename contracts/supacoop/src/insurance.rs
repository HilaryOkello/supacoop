use soroban_sdk::{token, vec, Address, Env, String, Vec};
use crate::{
    error::ContractError,
    storage,
    types::ClaimData,
};

// Any coop member can file an insurance claim for crop loss or other events.
// Returns the new claim_id.
pub fn file_claim(
    env: &Env,
    coop_id: u32,
    member: Address,
    amount: i128,
    reason: String,
) -> Result<u32, ContractError> {
    member.require_auth();
    // Coop must exist
    storage::get_coop(env, coop_id).ok_or(ContractError::CoopNotFound)?;
    // Caller must be a member
    let members = storage::get_members(env, coop_id);
    if !members.contains(member.clone()) {
        return Err(ContractError::NotMember);
    }
    let claim_id = storage::get_claim_count(env, coop_id);
    let claim = ClaimData {
        coop_id,
        member,
        amount,
        reason,
        approved: false,
        paid: false,
    };
    storage::set_claim(env, coop_id, claim_id, &claim);
    storage::set_claim_count(env, coop_id, claim_id + 1);
    Ok(claim_id)
}

// Admin reviews and approves an insurance claim; USDC is transferred from the
// pool to the claimant immediately upon approval.
pub fn approve_claim(env: &Env, coop_id: u32, claim_id: u32) -> Result<(), ContractError> {
    let coop = storage::get_coop(env, coop_id).ok_or(ContractError::CoopNotFound)?;
    coop.admin.require_auth();
    let mut claim =
        storage::get_claim(env, coop_id, claim_id).ok_or(ContractError::ClaimNotFound)?;
    // Guard: already paid out
    if claim.paid {
        return Err(ContractError::ClaimAlreadyPaid);
    }
    // Guard: pool must cover the claim
    let pool = storage::get_insurance_pool(env, coop_id);
    if pool < claim.amount {
        return Err(ContractError::InsufficientPool);
    }
    // Deduct from pool
    storage::set_insurance_pool(env, coop_id, pool - claim.amount);
    // Pay claimant
    let token_client = token::Client::new(env, &coop.token);
    let contract_address = env.current_contract_address();
    token_client.transfer(&contract_address, &claim.member, &claim.amount);
    // Mark claim settled
    claim.approved = true;
    claim.paid = true;
    storage::set_claim(env, coop_id, claim_id, &claim);
    Ok(())
}

// Returns the current USDC balance of a coop's insurance pool.
pub fn pool_balance(env: &Env, coop_id: u32) -> Result<i128, ContractError> {
    storage::get_coop(env, coop_id).ok_or(ContractError::CoopNotFound)?;
    Ok(storage::get_insurance_pool(env, coop_id))
}

// Returns all claims for a coop. Index in the Vec == claim_id.
pub fn get_claims(env: &Env, coop_id: u32) -> Result<Vec<ClaimData>, ContractError> {
    storage::get_coop(env, coop_id).ok_or(ContractError::CoopNotFound)?;
    let count = storage::get_claim_count(env, coop_id);
    let mut claims = vec![env];
    for i in 0..count {
        if let Some(claim) = storage::get_claim(env, coop_id, i) {
            claims.push_back(claim);
        }
    }
    Ok(claims)
}
