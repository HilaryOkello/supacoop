use soroban_sdk::{contracttype, Address, String};

#[contracttype]
pub struct CoopData {
    pub name: String,
    pub admin: Address,
    pub token: Address,
    pub insurance_bps: u32,
    pub active: bool,
}

#[contracttype]
pub struct BatchData {
    pub coop_id: u32,
    pub total_usdc: i128,
    pub buyer: Address,
    pub finalized: bool,
    pub insurance_paid: i128,
}

#[contracttype]
pub struct ClaimData {
    pub coop_id: u32,
    pub member: Address,
    pub amount: i128,
    pub reason: String,
    pub approved: bool,
    pub paid: bool,
}
