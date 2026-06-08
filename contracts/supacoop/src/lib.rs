#![no_std]
use soroban_sdk::{contract, contractimpl, Address, Env, String, Vec};

pub mod error;
pub mod insurance;
pub mod payout;
pub mod storage;
pub mod types;

use error::ContractError;
use types::{BatchData, ClaimData, CoopData};

#[contract]
pub struct SupaCoop;

#[contractimpl]
impl SupaCoop {
    pub fn create_coop(
        env: Env,
        name: String,
        founder: Address,
        token: Address,
        insurance_bps: u32,
    ) -> u32 {
        payout::create_coop(&env, name, founder, token, insurance_bps)
    }

    pub fn join_coop(env: Env, coop_id: u32, member: Address) -> Result<(), ContractError> {
        payout::join_coop(&env, coop_id, member)
    }

    pub fn deposit_payout(
        env: Env,
        coop_id: u32,
        buyer: Address,
        total_usdc: i128,
    ) -> Result<u32, ContractError> {
        payout::deposit_payout(&env, coop_id, buyer, total_usdc)
    }

    pub fn register_delivery(
        env: Env,
        coop_id: u32,
        batch_id: u32,
        member: Address,
        quantity: i128,
    ) -> Result<(), ContractError> {
        payout::register_delivery(&env, coop_id, batch_id, member, quantity)
    }

    pub fn finalize_batch(env: Env, coop_id: u32, batch_id: u32) -> Result<(), ContractError> {
        payout::finalize_batch(&env, coop_id, batch_id)
    }

    pub fn claim(
        env: Env,
        coop_id: u32,
        batch_id: u32,
        member: Address,
    ) -> Result<(), ContractError> {
        payout::claim(&env, coop_id, batch_id, member)
    }

    // Insurance
    pub fn file_claim(
        env: Env,
        coop_id: u32,
        member: Address,
        amount: i128,
        reason: String,
    ) -> Result<u32, ContractError> {
        insurance::file_claim(&env, coop_id, member, amount, reason)
    }

    pub fn approve_claim(
        env: Env,
        coop_id: u32,
        claim_id: u32,
    ) -> Result<(), ContractError> {
        insurance::approve_claim(&env, coop_id, claim_id)
    }

    pub fn pool_balance(env: Env, coop_id: u32) -> Result<i128, ContractError> {
        insurance::pool_balance(&env, coop_id)
    }

    // Views
    pub fn coop_status(env: Env, coop_id: u32) -> Result<CoopData, ContractError> {
        payout::coop_status(&env, coop_id)
    }

    pub fn member_shares(
        env: Env,
        coop_id: u32,
        batch_id: u32,
        member: Address,
    ) -> Result<i128, ContractError> {
        payout::member_shares(&env, coop_id, batch_id, member)
    }

    pub fn get_members(env: Env, coop_id: u32) -> Result<Vec<Address>, ContractError> {
        payout::get_members(&env, coop_id)
    }

    pub fn batch_status(env: Env, coop_id: u32, batch_id: u32) -> Result<BatchData, ContractError> {
        payout::batch_status(&env, coop_id, batch_id)
    }

    pub fn get_claims(env: Env, coop_id: u32) -> Result<Vec<ClaimData>, ContractError> {
        insurance::get_claims(&env, coop_id)
    }
}

mod test;
