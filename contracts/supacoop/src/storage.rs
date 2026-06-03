use soroban_sdk::{contracttype, Address, Env, Vec};

use crate::types::{BatchData, ClaimData, CoopData};

#[contracttype]
pub enum DataKey {
    CoopCount,
    Coop(u32),
    Members(u32),
    BatchCount(u32),
    InsurancePool(u32),
    Batch(u32, u32),
    Delivery(u32, u32, Address),
    Claimed(u32, u32, Address),
    ClaimCount(u32),
    Claim(u32, u32),
}

// ── CoopCount ────────────────────────────────────────────────────────────────

pub fn get_coop_count(env: &Env) -> u32 {
    env.storage()
        .persistent()
        .get(&DataKey::CoopCount)
        .unwrap_or(0)
}

pub fn set_coop_count(env: &Env, count: u32) {
    env.storage()
        .persistent()
        .set(&DataKey::CoopCount, &count);
}

// ── Coop ─────────────────────────────────────────────────────────────────────

pub fn get_coop(env: &Env, coop_id: u32) -> Option<CoopData> {
    env.storage().persistent().get(&DataKey::Coop(coop_id))
}

pub fn set_coop(env: &Env, coop_id: u32, coop: &CoopData) {
    env.storage()
        .persistent()
        .set(&DataKey::Coop(coop_id), coop);
}

// ── Members ──────────────────────────────────────────────────────────────────

pub fn get_members(env: &Env, coop_id: u32) -> Vec<Address> {
    env.storage()
        .persistent()
        .get(&DataKey::Members(coop_id))
        .unwrap_or_else(|| Vec::new(env))
}

pub fn set_members(env: &Env, coop_id: u32, members: &Vec<Address>) {
    env.storage()
        .persistent()
        .set(&DataKey::Members(coop_id), members);
}

// ── BatchCount ───────────────────────────────────────────────────────────────

pub fn get_batch_count(env: &Env, coop_id: u32) -> u32 {
    env.storage()
        .persistent()
        .get(&DataKey::BatchCount(coop_id))
        .unwrap_or(0)
}

pub fn set_batch_count(env: &Env, coop_id: u32, count: u32) {
    env.storage()
        .persistent()
        .set(&DataKey::BatchCount(coop_id), &count);
}

// ── InsurancePool ────────────────────────────────────────────────────────────

pub fn get_insurance_pool(env: &Env, coop_id: u32) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::InsurancePool(coop_id))
        .unwrap_or(0)
}

pub fn set_insurance_pool(env: &Env, coop_id: u32, balance: i128) {
    env.storage()
        .persistent()
        .set(&DataKey::InsurancePool(coop_id), &balance);
}

// ── Batch ────────────────────────────────────────────────────────────────────

pub fn get_batch(env: &Env, coop_id: u32, batch_id: u32) -> Option<BatchData> {
    env.storage()
        .persistent()
        .get(&DataKey::Batch(coop_id, batch_id))
}

pub fn set_batch(env: &Env, coop_id: u32, batch_id: u32, batch: &BatchData) {
    env.storage()
        .persistent()
        .set(&DataKey::Batch(coop_id, batch_id), batch);
}

// ── Delivery (quantity per member per batch) ──────────────────────────────────

pub fn get_delivery(env: &Env, coop_id: u32, batch_id: u32, member: &Address) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::Delivery(coop_id, batch_id, member.clone()))
        .unwrap_or(0)
}

pub fn set_delivery(env: &Env, coop_id: u32, batch_id: u32, member: &Address, quantity: i128) {
    env.storage()
        .persistent()
        .set(&DataKey::Delivery(coop_id, batch_id, member.clone()), &quantity);
}

// ── Claimed ──────────────────────────────────────────────────────────────────

pub fn get_claimed(env: &Env, coop_id: u32, batch_id: u32, member: &Address) -> bool {
    env.storage()
        .persistent()
        .get(&DataKey::Claimed(coop_id, batch_id, member.clone()))
        .unwrap_or(false)
}

pub fn set_claimed(env: &Env, coop_id: u32, batch_id: u32, member: &Address) {
    env.storage()
        .persistent()
        .set(&DataKey::Claimed(coop_id, batch_id, member.clone()), &true);
}

// ── ClaimCount ────────────────────────────────────────────────────────────────

pub fn get_claim_count(env: &Env, coop_id: u32) -> u32 {
    env.storage()
        .persistent()
        .get(&DataKey::ClaimCount(coop_id))
        .unwrap_or(0)
}

pub fn set_claim_count(env: &Env, coop_id: u32, count: u32) {
    env.storage()
        .persistent()
        .set(&DataKey::ClaimCount(coop_id), &count);
}

// ── Claim ────────────────────────────────────────────────────────────────────

pub fn get_claim(env: &Env, coop_id: u32, claim_id: u32) -> Option<ClaimData> {
    env.storage()
        .persistent()
        .get(&DataKey::Claim(coop_id, claim_id))
}

pub fn set_claim(env: &Env, coop_id: u32, claim_id: u32, claim: &ClaimData) {
    env.storage()
        .persistent()
        .set(&DataKey::Claim(coop_id, claim_id), claim);
}
