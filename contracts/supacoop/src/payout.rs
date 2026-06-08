use soroban_sdk::{token, Address, Env, String, Vec};

use crate::{
    error::ContractError,
    storage,
    types::{BatchData, CoopData},
};

pub fn create_coop(
    env: &Env,
    name: String,
    founder: Address,
    token: Address,
    insurance_bps: u32,
) -> u32 {
    founder.require_auth();

    let coop_id = storage::get_coop_count(env);

    let coop = CoopData {
        name,
        admin: founder.clone(),
        token,
        insurance_bps,
        active: true,
    };
    storage::set_coop(env, coop_id, &coop);
    storage::set_coop_count(env, coop_id + 1);

    // Founder is automatically a member
    let mut members = storage::get_members(env, coop_id);
    members.push_back(founder);
    storage::set_members(env, coop_id, &members);

    coop_id
}

pub fn deposit_payout(
    env: &Env,
    coop_id: u32,
    buyer: Address,
    total_usdc: i128,
) -> Result<u32, ContractError> {
    buyer.require_auth();

    let coop = storage::get_coop(env, coop_id).ok_or(ContractError::CoopNotFound)?;

    // Transfer USDC from buyer into this contract
    let token_client = token::Client::new(env, &coop.token);
    let contract_address = env.current_contract_address();
    token_client.transfer(&buyer, &contract_address, &total_usdc);

    let batch_id = storage::get_batch_count(env, coop_id);

    let batch = BatchData {
        coop_id,
        total_usdc,
        buyer,
        finalized: false,
        insurance_paid: 0,
    };
    storage::set_batch(env, coop_id, batch_id, &batch);
    storage::set_batch_count(env, coop_id, batch_id + 1);

    Ok(batch_id)
}

pub fn register_delivery(
    env: &Env,
    coop_id: u32,
    batch_id: u32,
    member: Address,
    quantity: i128,
) -> Result<(), ContractError> {
    let coop = storage::get_coop(env, coop_id).ok_or(ContractError::CoopNotFound)?;
    coop.admin.require_auth();

    let batch = storage::get_batch(env, coop_id, batch_id).ok_or(ContractError::BatchNotFound)?;
    if batch.finalized {
        return Err(ContractError::BatchAlreadyFinal);
    }

    let members = storage::get_members(env, coop_id);
    if !members.contains(member.clone()) {
        return Err(ContractError::NotMember);
    }

    storage::set_delivery(env, coop_id, batch_id, &member, quantity);

    Ok(())
}

pub fn finalize_batch(env: &Env, coop_id: u32, batch_id: u32) -> Result<(), ContractError> {
    let coop = storage::get_coop(env, coop_id).ok_or(ContractError::CoopNotFound)?;
    coop.admin.require_auth();

    let mut batch =
        storage::get_batch(env, coop_id, batch_id).ok_or(ContractError::BatchNotFound)?;
    if batch.finalized {
        return Err(ContractError::BatchAlreadyFinal);
    }

    // Compute total quantity across all members
    let members = storage::get_members(env, coop_id);
    let mut total_quantity: i128 = 0;
    for member in members.iter() {
        total_quantity += storage::get_delivery(env, coop_id, batch_id, &member);
    }

    if total_quantity == 0 {
        // Nothing registered — nothing to distribute, just mark finalized
        batch.finalized = true;
        storage::set_batch(env, coop_id, batch_id, &batch);
        return Ok(());
    }

    // Skim insurance cut and add to pool
    let insurance_cut = batch.total_usdc * coop.insurance_bps as i128 / 10_000;
    let distributable = batch.total_usdc - insurance_cut;

    let pool = storage::get_insurance_pool(env, coop_id);
    storage::set_insurance_pool(env, coop_id, pool + insurance_cut);

    // Rewrite each member's Delivery key to hold their USDC share (not raw quantity)
    for member in members.iter() {
        let qty = storage::get_delivery(env, coop_id, batch_id, &member);
        if qty > 0 {
            let share = distributable * qty / total_quantity;
            storage::set_delivery(env, coop_id, batch_id, &member, share);
        }
    }

    batch.finalized = true;
    batch.insurance_paid = insurance_cut;
    storage::set_batch(env, coop_id, batch_id, &batch);

    Ok(())
}

pub fn claim(env: &Env, coop_id: u32, batch_id: u32, member: Address) -> Result<(), ContractError> {
    member.require_auth();

    let coop = storage::get_coop(env, coop_id).ok_or(ContractError::CoopNotFound)?;

    let batch =
        storage::get_batch(env, coop_id, batch_id).ok_or(ContractError::BatchNotFound)?;
    if !batch.finalized {
        return Err(ContractError::BatchNotFinalized);
    }

    if storage::get_claimed(env, coop_id, batch_id, &member) {
        return Err(ContractError::AlreadyClaimed);
    }

    let share = storage::get_delivery(env, coop_id, batch_id, &member);
    if share == 0 {
        return Err(ContractError::NotMember);
    }

    storage::set_claimed(env, coop_id, batch_id, &member);

    let token_client = token::Client::new(env, &coop.token);
    let contract_address = env.current_contract_address();
    token_client.transfer(&contract_address, &member, &share);

    Ok(())
}

pub fn join_coop(env: &Env, coop_id: u32, member: Address) -> Result<(), ContractError> {
    member.require_auth();

    let coop = storage::get_coop(env, coop_id).ok_or(ContractError::CoopNotFound)?;
    let _ = coop; // existence confirmed

    let mut members = storage::get_members(env, coop_id);

    if members.contains(member.clone()) {
        return Err(ContractError::AlreadyMember);
    }

    members.push_back(member);
    storage::set_members(env, coop_id, &members);

    Ok(())
}

// Views

// Returns full CoopData for inspection
pub fn coop_status(env: &Env, coop_id: u32) -> Result<CoopData, ContractError> {
    storage::get_coop(env, coop_id).ok_or(ContractError::CoopNotFound)
}

// Returns USDC share of a member in a finalized batch.
// Errors with BatchNotFinalized if called before finalize_batch — value is
// only meaningful as a USDC amount after shares are computed.
pub fn member_shares(
    env: &Env,
    coop_id: u32,
    batch_id: u32,
    member: Address,
) -> Result<i128, ContractError> {
    storage::get_coop(env, coop_id).ok_or(ContractError::CoopNotFound)?;
    let batch = storage::get_batch(env, coop_id, batch_id).ok_or(ContractError::BatchNotFound)?;
    if !batch.finalized {
        return Err(ContractError::BatchNotFinalized);
    }
    Ok(storage::get_delivery(env, coop_id, batch_id, &member))
}

pub fn get_members(env: &Env, coop_id: u32) -> Result<Vec<Address>, ContractError> {
    storage::get_coop(env, coop_id).ok_or(ContractError::CoopNotFound)?;
    Ok(storage::get_members(env, coop_id))
}

pub fn batch_status(env: &Env, coop_id: u32, batch_id: u32) -> Result<BatchData, ContractError> {
    storage::get_coop(env, coop_id).ok_or(ContractError::CoopNotFound)?;
    storage::get_batch(env, coop_id, batch_id).ok_or(ContractError::BatchNotFound)
}
