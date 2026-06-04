#![no_std]
use soroban_sdk::{contract, contractimpl, Address, Env, String};

pub mod error;
pub mod payout;
pub mod storage;
pub mod types;

use error::ContractError;

#[contract]
pub struct SupaCoop;

#[contractimpl]
impl SupaCoopContract {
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
}

mod test;
