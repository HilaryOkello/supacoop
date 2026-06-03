use soroban_sdk::{Address, Env, String};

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
